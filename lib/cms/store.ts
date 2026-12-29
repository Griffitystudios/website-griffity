import "server-only";
import { clean, Problem, slugify, type Data } from "./clean";
import { all, log, one, run, together } from "./db";
import { getCollection, getPage, type Collection } from "./schema";

export type Item = { id: number; collection: string; slug: string; position: number; draft: Data; live: Data | null; liveSlug: string | null; review: boolean; createdAt: number; updatedAt: number; updatedBy: string; publishedAt: number | null };
type Row = { id: number; collection: string; slug: string; position: number; draft: string; live: string | null; live_slug: string | null; review: number; created_at: number; updated_at: number; updated_by: string; published_at: number | null };

const read = (r: Row): Item => ({ id: r.id, collection: r.collection, slug: r.slug, position: r.position, draft: JSON.parse(r.draft), live: r.live ? JSON.parse(r.live) : null, liveSlug: r.live_slug, review: r.review === 1, createdAt: r.created_at, updatedAt: r.updated_at, updatedBy: r.updated_by, publishedAt: r.published_at });

export const listItems = (collection: string) => all<Row>("SELECT * FROM items WHERE collection = ? ORDER BY position, id", collection).map(read);
export const getItem = (collection: string, id: number) => {
  const row = one<Row>("SELECT * FROM items WHERE collection = ? AND id = ?", collection, id);
  return row ? read(row) : null;
};
/** "changed" means the live version is older than the draft */
export const stateOf = (i: Item): "draft" | "live" | "changed" => (!i.live ? "draft" : JSON.stringify(i.live) === JSON.stringify(i.draft) && i.liveSlug === i.slug ? "live" : "changed");

const KEEP_VERSIONS = 30;
function keepVersion(target: string, data: string, by: string) {
  run("INSERT INTO versions (target, data, at, by) VALUES (?, ?, ?, ?)", target, data, Date.now(), by);
  run("DELETE FROM versions WHERE target = ? AND id NOT IN (SELECT id FROM versions WHERE target = ? ORDER BY id DESC LIMIT ?)", target, target, KEEP_VERSIONS);
}
export const listVersions = (target: string) => all<{ id: number; at: number; by: string }>("SELECT id, at, by FROM versions WHERE target = ? ORDER BY id DESC", target);
export const getVersion = (target: string, id: number): Data | null => {
  const row = one<{ data: string }>("SELECT data FROM versions WHERE target = ? AND id = ?", target, id);
  return row ? JSON.parse(row.data) : null;
};

function freeSlug(c: Collection, wanted: string, id: number | null, exact: boolean) {
  const base = slugify(wanted) || `${c.one}-${Date.now().toString(36)}`;
  for (let n = 1; ; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    const taken = one<{ id: number }>("SELECT id FROM items WHERE collection = ? AND (slug = ? OR live_slug = ?) AND id <> ?", c.key, slug, slug, id ?? -1);
    if (!taken) return slug;
    if (exact) throw new Problem(`The address “${slug}” is already used by another ${c.one}.`);
  }
}

export type Mode = "draft" | "review" | "publish";
const newer = (by: string) => new Problem(`${by} changed this while you had it open. Copy your changes, reload the page and add them again.`);

export function saveItem(key: string, id: number | null, input: unknown, wantedSlug: string, mode: Mode, seen: number, by: string): Item {
  const c = getCollection(key);
  if (!c) throw new Problem("Unknown part of the website.");
  const data = clean(input, c.fields, mode === "publish");
  const name = String(data[c.title] || "");
  if (!name) throw new Problem(`“${c.fields.find((f) => f.name === c.title)!.label}” is empty.`);
  const json = JSON.stringify(data);
  const now = Date.now();

  return together(() => {
    const before = id === null ? null : getItem(key, id);
    if (id !== null && !before) throw new Problem("This was deleted by someone else.");
    if (before && before.updatedAt !== seen) throw newer(before.updatedBy);
    // Existing pages keep their address when the title changes, unless someone types a new one
    const typed = Boolean(wantedSlug && slugify(wantedSlug) !== before?.slug);
    const slug = before && !typed ? before.slug : freeSlug(c, wantedSlug || name, id, typed);
    let itemId = id;
    if (itemId === null) {
      // New things go to the top, except where the order is by date
      const edge = one<{ low: number | null }>("SELECT MIN(position) AS low FROM items WHERE collection = ?", key)?.low ?? 0;
      const bottom = one<{ high: number | null }>("SELECT MAX(position) AS high FROM items WHERE collection = ?", key)?.high ?? 0;
      const position = ["jobs", "testimonials"].includes(key) ? edge - 1 : bottom + 1;
      itemId = Number(run("INSERT INTO items (collection, slug, position, draft, created_at, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?)", key, slug, position, json, now, now, by).lastInsertRowid);
    } else run("UPDATE items SET slug = ?, draft = ?, updated_at = ?, updated_by = ? WHERE id = ?", slug, json, now, by, itemId);

    if (mode === "publish") {
      if (before?.live) keepVersion(`item:${itemId}`, JSON.stringify(before.live), before.updatedBy);
      // Links to the old address keep working
      if (before?.liveSlug && before.liveSlug !== slug) run("INSERT OR REPLACE INTO old_addresses (collection, slug, item_id) VALUES (?, ?, ?)", key, before.liveSlug, itemId);
      run("DELETE FROM old_addresses WHERE collection = ? AND slug = ?", key, slug);
      run("UPDATE items SET live = ?, live_slug = ?, review = 0, published_at = ? WHERE id = ?", json, slug, now, itemId);
      log(by, `Published the ${c.one} “${name}”`);
    } else {
      run("UPDATE items SET review = ? WHERE id = ?", mode === "review" ? 1 : 0, itemId);
      log(by, mode === "review" ? `Sent the ${c.one} “${name}” for review` : `Saved a draft of the ${c.one} “${name}”`);
    }
    return getItem(key, itemId)!;
  });
}

export function hideItem(key: string, id: number, by: string) {
  const c = getCollection(key)!;
  const item = getItem(key, id);
  if (!item?.live) return;
  run("UPDATE items SET live = NULL, live_slug = NULL, published_at = NULL, updated_at = ?, updated_by = ? WHERE id = ?", Date.now(), by, id);
  log(by, `Took the ${c.one} “${item.draft[c.title]}” off the website`);
}
export function deleteItem(key: string, id: number, by: string) {
  const c = getCollection(key)!;
  const item = getItem(key, id);
  if (!item) return;
  together(() => {
    run("DELETE FROM items WHERE id = ?", id);
    run("DELETE FROM versions WHERE target = ?", `item:${id}`);
    log(by, `Deleted the ${c.one} “${item.draft[c.title]}”`);
  });
}
/** Puts one on the homepage or takes it off, from the list. Other changes that are not published yet stay unpublished. */
export function setOnHome(key: string, id: number, on: boolean, by: string) {
  const c = getCollection(key);
  if (!c?.fields.some((f) => f.name === "home")) throw new Problem("This is never on the homepage.");
  together(() => {
    const item = getItem(key, id);
    if (!item) throw new Problem("This was deleted by someone else.");
    const change = (data: Data | null) => data && JSON.stringify({ ...data, home: on });
    run("UPDATE items SET draft = ?, live = ?, updated_at = ?, updated_by = ? WHERE id = ?", change(item.draft), change(item.live), Date.now(), by, id);
    log(by, `${on ? "Put" : "Took"} the ${c.one} “${item.draft[c.title]}” ${on ? "on" : "off"} the homepage`);
  });
}
export function orderItems(key: string, ids: number[], by: string) {
  const c = getCollection(key)!;
  together(() => {
    ids.forEach((id, position) => run("UPDATE items SET position = ? WHERE id = ? AND collection = ?", position, id, key));
    log(by, `Changed the order of ${c.label.toLowerCase()}`);
  });
}

// ----- Pages -----

export type PageRow = { key: string; draft: Data; live: Data; review: boolean; updatedAt: number; updatedBy: string };
export function getPageRow(key: string): PageRow | null {
  const r = one<{ key: string; draft: string; live: string; review: number; updated_at: number; updated_by: string }>("SELECT * FROM pages WHERE key = ?", key);
  return r ? { key: r.key, draft: JSON.parse(r.draft), live: JSON.parse(r.live), review: r.review === 1, updatedAt: r.updated_at, updatedBy: r.updated_by } : null;
}
export const pageChanged = (p: PageRow) => JSON.stringify(p.draft) !== JSON.stringify(p.live);

export function savePage(key: string, input: unknown, mode: Mode, seen: number, by: string): PageRow {
  const page = getPage(key);
  if (!page) throw new Problem("Unknown page.");
  const json = JSON.stringify(clean(input, page.fields, mode === "publish"));
  return together(() => {
    const before = getPageRow(key)!;
    if (before.updatedAt !== seen) throw newer(before.updatedBy);
    if (mode === "publish") {
      keepVersion(`page:${key}`, JSON.stringify(before.live), before.updatedBy);
      run("UPDATE pages SET draft = ?, live = ?, review = 0, updated_at = ?, updated_by = ? WHERE key = ?", json, json, Date.now(), by, key);
    } else run("UPDATE pages SET draft = ?, review = ?, updated_at = ?, updated_by = ? WHERE key = ?", json, mode === "review" ? 1 : 0, Date.now(), by, key);
    log(by, `${mode === "publish" ? "Published" : mode === "review" ? "Sent for review:" : "Saved a draft of"} ${page.label}`);
    return getPageRow(key)!;
  });
}
