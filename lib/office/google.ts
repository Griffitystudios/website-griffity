import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes, scryptSync } from "node:crypto";
import { after } from "next/server";
import { Problem } from "@/lib/cms/clean";
import { address } from "./address";
import type { Entry } from "./calendar";
import { all, one, run } from "./db";
import { notify } from "./notices";
import { getPeople } from "./people";
import { now } from "./team";

// Each person connects their own Google account. Their meetings and deadlines go to a separate calendar,
// "Griffity office", which only this app writes in. Their own Google events are read when they open the
// calendar, shown to them alone, and never stored.

const test = process.env.GOOGLE_TEST_SERVER; // a stand-in for Google in tests
const at = { ask: test ? `${test}/auth` : "https://accounts.google.com/o/oauth2/v2/auth", token: test ? `${test}/token` : "https://oauth2.googleapis.com/token", revoke: test ? `${test}/revoke` : "https://oauth2.googleapis.com/revoke", api: test ? `${test}/calendar/v3` : "https://www.googleapis.com/calendar/v3" };
const WRITE = "https://www.googleapis.com/auth/calendar.app.created";
const READ = "https://www.googleapis.com/auth/calendar.events.owned.readonly";
const id = () => process.env.GOOGLE_CLIENT_ID ?? "";
const secret = () => process.env.GOOGLE_CLIENT_SECRET ?? "";
export const googleReady = () => Boolean(id() && secret());
const back = () => `${address()}/office/google/callback`;

// The key to someone's Google is stored locked, so a copy of the database alone opens nothing
let lock: { from: string; key: Buffer } | undefined;
const key = () => {
  if (lock?.from !== secret()) lock = { from: secret(), key: scryptSync(secret(), "griffity-google", 32) };
  return lock.key;
};
function close(text: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  return Buffer.concat([iv, c.update(text, "utf8"), c.final(), c.getAuthTag()]).toString("base64");
}
function unlock(value: string) {
  const b = Buffer.from(value, "base64");
  const d = createDecipheriv("aes-256-gcm", key(), b.subarray(0, 12));
  d.setAuthTag(b.subarray(-16));
  return Buffer.concat([d.update(b.subarray(12, -16)), d.final()]).toString("utf8");
}

type Link = { user_id: number; email: string; token: string; calendar: string; problem: string; at: number; synced_at: number | null };
const linkOf = (user: number) => one<Link>("SELECT * FROM google_links WHERE user_id = ?", user);
export type GoogleState = { ready: boolean; email: string; problem: string } | null;
export function googleState(user: number): GoogleState {
  const link = linkOf(user);
  return { ready: googleReady(), email: link?.email ?? "", problem: link?.problem ?? "" };
}

// ----- Connecting -----

export function startConnect() {
  if (!googleReady()) throw new Problem("Google is not set up yet.");
  const state = randomBytes(24).toString("base64url");
  const verifier = randomBytes(48).toString("base64url");
  const url = new URL(at.ask);
  url.search = new URLSearchParams({ client_id: id(), redirect_uri: back(), response_type: "code", scope: `openid email ${WRITE} ${READ}`, access_type: "offline", prompt: "consent", include_granted_scopes: "false", state, code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256" }).toString();
  return { url: url.toString(), cookie: `${state}.${verifier}` };
}
const post = (url: string, form: Record<string, string>) => fetch(url, { method: "POST", body: new URLSearchParams(form), signal: AbortSignal.timeout(15_000), cache: "no-store" });

export async function finishConnect(user: number, code: string, verifier: string) {
  const r = await post(at.token, { client_id: id(), client_secret: secret(), code, code_verifier: verifier, grant_type: "authorization_code", redirect_uri: back() });
  const t = (await r.json().catch(() => ({}))) as { access_token?: string; refresh_token?: string; scope?: string; id_token?: string; expires_in?: number };
  if (!r.ok || !t.access_token || !t.refresh_token) throw new Problem("Google did not let us in. Please try again.");
  const scopes = (t.scope ?? "").split(" ");
  if (!scopes.includes(WRITE) || !scopes.includes(READ)) throw new Problem("Tick both boxes about your calendar on the Google page, then it works.");
  // Straight from Google over a safe connection, so the content can be trusted
  const email = String((JSON.parse(Buffer.from(t.id_token?.split(".")[1] ?? "", "base64url").toString() || "{}") as { email?: string }).email ?? "").slice(0, 254);
  const old = linkOf(user);
  const same = old && old.email === email;
  if (old && !same) await forget(user);
  run("INSERT INTO google_links (user_id, email, token, at) VALUES (?, ?, ?, ?) ON CONFLICT (user_id) DO UPDATE SET token = excluded.token, problem = '', at = excluded.at", user, email, close(t.refresh_token), Date.now());
  passes.set(user, { token: t.access_token, until: Date.now() + ((t.expires_in ?? 3600) - 120) * 1000 });
  await sync(user);
}
/** Takes our calendar out of their Google and gives the key back */
export async function forget(user: number) {
  const link = linkOf(user);
  if (!link) return;
  try {
    if (link.calendar) await call(user, "DELETE", `/calendars/${encodeURIComponent(link.calendar)}`);
    await post(at.revoke, { token: unlock(link.token) });
  } catch (error) {
    console.error("Google: could not tidy up after disconnecting:", error instanceof Error ? error.message : error);
  }
  passes.delete(user);
  run("DELETE FROM google_items WHERE user_id = ?", user);
  run("DELETE FROM google_links WHERE user_id = ?", user);
}

// ----- Talking to Google -----

const passes = new Map<number, { token: string; until: number }>();
class Lost extends Error {}
async function pass(user: number) {
  const have = passes.get(user);
  if (have && have.until > Date.now()) return have.token;
  const link = linkOf(user);
  if (!link) throw new Lost("Not connected");
  let refresh: string;
  try { refresh = unlock(link.token); } catch { throw new Lost("The key cannot be read"); }
  const r = await post(at.token, { client_id: id(), client_secret: secret(), refresh_token: refresh, grant_type: "refresh_token" });
  const t = (await r.json().catch(() => ({}))) as { access_token?: string; expires_in?: number; error?: string };
  if (t.error === "invalid_grant") throw new Lost("Google took the key back");
  if (!r.ok || !t.access_token) throw new Error(`Google answered ${r.status} for a pass`);
  passes.set(user, { token: t.access_token, until: Date.now() + ((t.expires_in ?? 3600) - 120) * 1000 });
  return t.access_token;
}
async function call<T>(user: number, method: string, path: string, body?: object): Promise<{ status: number; data: T }> {
  for (let tries = 0; ; tries++) {
    const r = await fetch(at.api + path, { method, headers: { authorization: `Bearer ${await pass(user)}`, ...(body && { "content-type": "application/json" }) }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(15_000), cache: "no-store" });
    if (r.status === 401 && !tries) { passes.delete(user); continue; }
    if ((r.status === 429 || r.status >= 500) && tries < 2) { await new Promise((done) => setTimeout(done, 800 * (tries + 1))); continue; }
    return { status: r.status, data: (await r.json().catch(() => ({}))) as T };
  }
}
/** Google no longer lets us in: say so once, in the office */
function lost(user: number) {
  passes.delete(user);
  if (run("UPDATE google_links SET problem = 'Connect again' WHERE user_id = ? AND problem = ''", user).changes) notify([user], null, "Your Google Calendar is no longer connected. Connect it again from the calendar page.", "/office/calendar");
}

// ----- Office to Google -----

type Item = { summary: string; description: string; location: string; start: object; end: object; source: { title: string; url: string } };
const next = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
const later = (time: string) => { const m = Math.min(1439, Number(time.slice(0, 2)) * 60 + Number(time.slice(3)) + 60); return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
const zone = "Asia/Kathmandu";

function wanted(user: number) {
  const from = new Date(Date.parse(`${now().day}T00:00:00Z`) - 7 * 86_400_000).toISOString().slice(0, 10);
  const department = getPeople().find((p) => p.id === user)?.department ?? -1;
  const site = address();
  const items = new Map<string, Item>();
  for (const e of all<{ id: number; title: string; day: string; start: string; finish: string; place: string; about: string }>("SELECT e.id, e.title, e.day, e.start, e.finish, e.place, e.about FROM events e WHERE e.day >= ?3 AND NOT EXISTS (SELECT 1 FROM event_people x WHERE x.event_id = e.id AND x.user_id = ?1 AND x.answer = 'no') AND (e.by_id = ?1 OR EXISTS (SELECT 1 FROM event_people x WHERE x.event_id = e.id AND x.user_id = ?1) OR (NOT EXISTS (SELECT 1 FROM event_people x WHERE x.event_id = e.id) AND (e.department_id IS NULL OR e.department_id = ?2))) ORDER BY e.day LIMIT 300", user, department, from)) {
    const url = `${site}/office/calendar?m=${e.day.slice(0, 7)}&meeting=${e.id}`;
    items.set(`m${e.id}`, { summary: e.title, description: [e.about, url].filter(Boolean).join("\n\n"), location: e.place, start: e.start ? { dateTime: `${e.day}T${e.start}:00`, timeZone: zone, date: null } : { date: e.day, dateTime: null }, end: e.start ? { dateTime: `${e.day}T${e.finish || later(e.start)}:00`, timeZone: zone, date: null } : { date: next(e.day), dateTime: null }, source: { title: "Griffity office", url } });
  }
  for (const t of all<{ id: number; title: string; due: string; project_id: number | null; project: string | null }>("SELECT t.id, t.title, t.due, t.project_id, p.name AS project FROM tasks t LEFT JOIN projects p ON p.id = t.project_id WHERE t.assignee_id = ? AND t.state <> 'done' AND t.due >= ? ORDER BY t.due LIMIT 300", user, from)) {
    const url = `${site}${t.project_id ? `/office/projects/${t.project_id}?task=${t.id}` : `/office/tasks?task=${t.id}`}`;
    items.set(`t${t.id}`, { summary: `Due: ${t.title}`, description: [t.project, url].filter(Boolean).join("\n\n"), location: "", start: { date: t.due, dateTime: null }, end: { date: next(t.due), dateTime: null }, source: { title: "Griffity office", url } });
  }
  return items;
}

const busy = new Map<number, Promise<void>>();
/** Makes their "Griffity office" calendar the same as the office. Only what changed is sent. */
export function sync(user: number): Promise<void> {
  const work = (busy.get(user) ?? Promise.resolve()).then(() => bring(user)).catch((error) => {
    if (error instanceof Lost) lost(user);
    else console.error("Google Calendar:", error instanceof Error ? error.message : error);
  });
  const held = work.finally(() => { if (busy.get(user) === held) busy.delete(user); });
  busy.set(user, held);
  return held;
}
async function bring(user: number, again = false): Promise<void> {
  const link = linkOf(user);
  if (!link || link.problem || !googleReady()) return;
  const want = wanted(user);
  const have = new Map(all<{ key: string; google_id: string; mark: string }>("SELECT key, google_id, mark FROM google_items WHERE user_id = ?", user).map((x) => [x.key, x]));
  const mark = (item: Item) => createHash("sha256").update(JSON.stringify(item)).digest("hex").slice(0, 32);
  const gone = [...have.values()].filter((x) => !want.has(x.key));
  const changed = [...want].filter(([k, item]) => have.get(k)?.mark !== mark(item));
  if (link.calendar && !gone.length && !changed.length) return void run("UPDATE google_links SET synced_at = ? WHERE user_id = ?", Date.now(), user);

  let calendar = link.calendar;
  if (!calendar) {
    const made = await call<{ id?: string }>(user, "POST", "/calendars", { summary: "Griffity office", description: "Your meetings and deadlines from the Griffity office. Changes made here are not sent back.", timeZone: zone });
    if (!made.data.id) throw new Error(`Google answered ${made.status} for a new calendar`);
    calendar = made.data.id;
    run("UPDATE google_links SET calendar = ? WHERE user_id = ?", calendar, user);
  }
  const path = `/calendars/${encodeURIComponent(calendar)}/events`;
  for (const x of gone) {
    const r = await call(user, "DELETE", `${path}/${x.google_id}`);
    if (r.status < 300 || r.status === 404 || r.status === 410) run("DELETE FROM google_items WHERE user_id = ? AND key = ?", user, x.key);
  }
  for (const [k, item] of changed) {
    const old = have.get(k);
    let r = old ? await call<{ id?: string }>(user, "PATCH", `${path}/${old.google_id}`, { ...item, status: "confirmed" }) : null;
    if (!r || r.status === 404 || r.status === 410) r = await call<{ id?: string }>(user, "POST", path, item);
    if (r.status === 404 && !again) {
      // They removed the whole calendar in Google: start again with a new one
      run("DELETE FROM google_items WHERE user_id = ?", user);
      run("UPDATE google_links SET calendar = '' WHERE user_id = ?", user);
      return bring(user, true);
    }
    if (!r.data.id) throw new Error(`Google answered ${r.status} for “${k}”`);
    run("INSERT INTO google_items (user_id, key, google_id, mark) VALUES (?, ?, ?, ?) ON CONFLICT (user_id, key) DO UPDATE SET google_id = excluded.google_id, mark = excluded.mark", user, k, r.data.id, mark(item));
  }
  run("UPDATE google_links SET synced_at = ? WHERE user_id = ?", Date.now(), user);
}
/** After something with a date changed. People without changes cost nothing: the check is in our own database. */
export function syncSoon() {
  if (!googleReady()) return;
  const linked = all<{ user_id: number }>("SELECT user_id FROM google_links WHERE problem = ''");
  if (linked.length) after(() => Promise.all(linked.map((l) => sync(l.user_id))));
}
/** Every hour: catches what was missed, and disconnects people who left */
export async function syncEveryone() {
  if (!googleReady()) return;
  const people = getPeople();
  for (const { user_id } of all<{ user_id: number }>("SELECT user_id FROM google_links")) {
    if (people.some((p) => p.id === user_id && p.active)) await sync(user_id);
    else await forget(user_id);
  }
}

// ----- Google to office -----

type GoogleEvent = { id: string; status?: string; summary?: string; location?: string; htmlLink?: string; eventType?: string; start?: { date?: string; dateTime?: string }; end?: { date?: string; dateTime?: string } };
const recent = new Map<string, { until: number; list: Entry[] }>();
const local = (iso: string) => { const d = new Date(Date.parse(iso) + 345 * 60_000).toISOString(); return { day: d.slice(0, 10), time: d.slice(11, 16) }; };
/** This person's own Google events. Kept two minutes in memory, never saved. */
export async function googleEntries(user: number, first: string, last: string): Promise<Entry[]> {
  const link = linkOf(user);
  if (!link || link.problem || !googleReady()) return [];
  const name = `${user}:${link.at}:${first}:${last}`;
  const kept = recent.get(name);
  if (kept && kept.until > Date.now()) return kept.list;
  const list: Entry[] = [];
  try {
    let page = "";
    for (let i = 0; i < 4; i++) {
      const r = await call<{ items?: GoogleEvent[]; nextPageToken?: string }>(user, "GET", `/calendars/primary/events?${new URLSearchParams({ timeMin: `${first}T00:00:00+05:45`, timeMax: `${next(last)}T00:00:00+05:45`, singleEvents: "true", orderBy: "startTime", maxResults: "250", ...(page && { pageToken: page }) })}`);
      if (r.status !== 200) throw new Error(`Google answered ${r.status} for the list`);
      for (const e of r.data.items ?? []) {
        if (e.status === "cancelled" || e.eventType === "workingLocation" || !e.start) continue;
        const more = { kind: "google" as const, title: (e.summary || "Busy").slice(0, 200), more: (e.location ?? "").slice(0, 200), href: e.htmlLink?.startsWith("https://") ? e.htmlLink : "" };
        if (e.start.date) for (let day = e.start.date < first ? first : e.start.date; day < (e.end?.date ?? next(e.start.date)) && day <= last; day = next(day)) list.push({ ...more, key: `g${e.id}-${day}`, day, start: "", finish: "" });
        else if (e.start.dateTime) { const a = local(e.start.dateTime), b = local(e.end?.dateTime ?? e.start.dateTime); list.push({ ...more, key: `g${e.id}`, day: a.day, start: a.time, finish: b.day === a.day ? b.time : "" }); }
      }
      page = r.data.nextPageToken ?? "";
      if (!page) break;
    }
  } catch (error) {
    if (error instanceof Lost) lost(user);
    else console.error("Google Calendar:", error instanceof Error ? error.message : error);
    return [];
  }
  if (recent.size > 500) recent.clear();
  recent.set(name, { until: Date.now() + 120_000, list });
  return list;
}
