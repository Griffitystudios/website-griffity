// Brings the website's content (projects, articles, pages, pictures) from the test site to the live site.
// Everything in the office stays as it is on the live site: people, passwords, clients, invoices, messages, visitors.
// What was changed later on the live site than on the test site also stays, and is shown in a list.
// Used by deploy/copy-website.sh, while both sites stand still. /from = test data, /to = live data.
import { DatabaseSync } from "node:sqlite";
import { cpSync, existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";

const from = process.env.FROM || "/from", to = process.env.TO || "/to", since = Number(process.env.SINCE || 0) * 1000;
const stop = (why) => { console.error(`STOPPED, nothing was changed: ${why}`); process.exit(1); };

// Read a copy of the test database, so the test site itself is never touched
const temp = mkdtempSync("/tmp/copy-");
for (const f of readdirSync(from).filter((f) => f.startsWith("griffity.db"))) cpSync(path.join(from, f), path.join(temp, f));
const test = new DatabaseSync(path.join(temp, "griffity.db")), live = new DatabaseSync(path.join(to, "griffity.db"));
const version = (db) => db.prepare("PRAGMA user_version").get().user_version;
if (version(test) !== version(live)) stop(`the test site (${version(test)}) and the live site (${version(live)}) are not on the same version. Update both first.`);

const all = (db, sql, ...v) => db.prepare(sql).all(...v);
const name = (i) => { const d = JSON.parse(i.draft); return `${i.collection}: ${d.name || d.title || d.question || i.slug}`; };
const put = (table, row) => { const k = Object.keys(row); live.prepare(`INSERT INTO ${table} (${k.join(", ")}) VALUES (${k.map(() => "?").join(", ")})`).run(...k.map((c) => row[c])); };

const testItems = all(test, "SELECT * FROM items"), liveItems = all(live, "SELECT * FROM items");
if (!testItems.length) stop("the test site has no content");
const at = (i) => Math.max(i.updated_at, i.published_at ?? 0);
const same = (a, b) => a.id === b.id && a.collection === b.collection && a.created_at === b.created_at;
const kept = [], changed = [], added = [], removed = [];
const rows = testItems.map((t) => {
  const l = liveItems.find((x) => same(x, t));
  if (!l) { added.push(name(t)); return t; }
  if (at(l) > at(t)) { kept.push(name(l)); return { ...l, position: t.position }; }
  if (l.draft !== t.draft || l.live !== t.live || l.live_slug !== t.live_slug) changed.push(name(t));
  return t;
});
// Made on the live site itself after the last copy: keep it, with a new number when the old one is taken
let free = Math.max(0, ...testItems.map((i) => i.id), ...liveItems.map((i) => i.id)) + 1;
for (const l of liveItems.filter((l) => !testItems.some((t) => same(l, t)))) {
  if (!since || l.created_at <= since) { removed.push(name(l)); continue; }
  let slug = l.slug; while (rows.some((r) => r.collection === l.collection && (r.slug === slug || r.live_slug === slug))) slug += "-2";
  rows.push({ ...l, id: rows.some((r) => r.id === l.id) ? free++ : l.id, slug, live_slug: l.live_slug && (slug === l.slug ? l.live_slug : slug) }); kept.push(name(l));
}
const livePages = all(live, "SELECT * FROM pages");
const pages = all(test, "SELECT * FROM pages").map((t) => {
  const l = livePages.find((x) => x.key === t.key);
  if (l && l.updated_at > t.updated_at) { kept.push(`page: ${t.key}`); return l; }
  if (!l || l.draft !== t.draft || l.live !== t.live) changed.push(`page: ${t.key}`);
  return t;
});

// The pictures first: a picture too many does no harm, a missing one does
if (existsSync(path.join(from, "uploads"))) cpSync(path.join(from, "uploads"), path.join(to, "uploads"), { recursive: true, force: false });
live.exec("PRAGMA foreign_keys = OFF; BEGIN IMMEDIATE");
try {
  live.exec("DELETE FROM old_addresses; DELETE FROM items; DELETE FROM pages; DELETE FROM versions");
  for (const r of rows) put("items", r);
  for (const p of pages) put("pages", p);
  for (const r of all(test, "SELECT * FROM old_addresses")) if (rows.some((i) => i.id === r.item_id)) put("old_addresses", r);
  for (const r of all(test, "SELECT * FROM versions")) put("versions", r);
  const known = new Set(all(live, "SELECT url FROM media").map((m) => m.url));
  for (const m of all(test, "SELECT * FROM media")) if (!known.has(m.url)) put("media", m);
  live.prepare("INSERT INTO activity (at, by, text) VALUES (?, ?, ?)").run(Date.now(), "Griffity", "Copied the website content from the test site");
  live.exec("COMMIT");
} catch (error) { live.exec("ROLLBACK"); live.close(); stop(error.message); }
live.close(); test.close();
rmSync(path.join(to, "covers"), { recursive: true, force: true }); // drawn again by the website
rmSync(temp, { recursive: true, force: true });

const show = (title, l) => { console.log(`\n${title}: ${l.length}`); for (const x of l) console.log(`  - ${x}`); };
show("New on the live site", added); show("Updated on the live site", changed); show("Taken away, because it is not on the test site", removed);
show("Left alone, because it was changed later on the live site", kept);
