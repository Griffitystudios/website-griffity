import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { clientIp } from "@/lib/form-security";
import { all, db, one, run } from "./db";
import { countryOf } from "./zones";
import { dayOf, sourceOf, type Click } from "./words";

const bots = /bot|crawl|spider|slurp|preview|scan|monitor|fetch|headless|lighthouse|pagespeed|curl|wget|python|node|axios|java\/|go-http|facebookexternalhit|whatsapp|telegram|embedly|gtmetrix|pingdom|uptime/i;
const clean = (value: unknown, max: number) => (typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, max) : "");

/**
 * The same person is the same code for one day only. The day's secret is deleted afterwards,
 * so nobody, not even we, can find out later who it was.
 */
function visitorOf(request: Request, day: string) {
  let salt = one<{ salt: string }>("SELECT salt FROM days WHERE day = ?", day)?.salt;
  if (!salt) {
    run("INSERT OR IGNORE INTO days (day, salt) VALUES (?, ?)", day, randomBytes(24).toString("base64url"));
    run("DELETE FROM days WHERE day <> ?", day);
    salt = one<{ salt: string }>("SELECT salt FROM days WHERE day = ?", day)!.salt;
  }
  return createHash("sha256").update(`${salt}|${clientIp(request) ?? ""}|${request.headers.get("user-agent") ?? ""}`).digest("base64url").slice(0, 16);
}
export const isBot = (request: Request) => { const agent = request.headers.get("user-agent") ?? ""; return agent.length < 20 || bots.test(agent); };
const deviceOf = (agent: string) => (/ipad|tablet|kindle|silk|android(?!.*mobile)/i.test(agent) ? "Tablet" : /mobi|iphone|ipod|android/i.test(agent) ? "Phone" : "Computer");

type Seen = { source: string; campaign: string; device: string; country: string; path: string };
const known = (visitor: string) => one<Seen>("SELECT source, campaign, device, country, path FROM hits WHERE visitor = ? ORDER BY id DESC LIMIT 1", visitor);

export function countView(request: Request, sent: Record<string, unknown>, path: string) {
  const day = dayOf(Date.now()), visitor = visitorOf(request, day), before = known(visitor);
  const from = sourceOf(clean(sent.from, 300), clean(sent.source, 60), request.headers.get("host") ?? "");
  run("INSERT OR IGNORE INTO hits (at, day, visitor, kind, path, source, campaign, device, country, key) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", Date.now(), day, visitor, sent.missing === true ? "missing" : "view", path,
    from || before?.source || "Direct", clean(sent.campaign, 60) || before?.campaign || "", deviceOf(request.headers.get("user-agent") ?? ""), countryOf(sent.zone) || before?.country || "", /^[\w-]{16,40}$/.test(String(sent.key)) ? String(sent.key) : null);
}
/** How long the page was looked at. Sent again when someone comes back to the tab. */
export function countTime(sent: Record<string, unknown>) {
  const seconds = Math.min(1800, Math.max(0, Math.round(Number(sent.seconds)) || 0));
  if (seconds) run("UPDATE hits SET seconds = MAX(seconds, ?) WHERE key = ? AND at > ?", seconds, String(sent.key), Date.now() - 86_400_000);
}
/** A click on call, email or WhatsApp, or a form that was sent. Keeps where this visitor came from. */
export function countAction(request: Request, kind: Click | "message" | "application", path: string) {
  try {
    if (isBot(request)) return;
    const day = dayOf(Date.now()), visitor = visitorOf(request, day), before = known(visitor);
    run("INSERT INTO hits (at, day, visitor, kind, path, source, campaign, device, country) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", Date.now(), day, visitor, kind, path || before?.path || "/", before?.source ?? "Direct", before?.campaign ?? "", deviceOf(request.headers.get("user-agent") ?? ""), before?.country ?? "");
  } catch (error) {
    console.error("A visit could not be counted:", error); // counting must never stop a form
  }
}
/** After 25 months, so this year and the year before can always be compared */
export const dropOldVisits = () => run("DELETE FROM hits WHERE at < ?", Date.now() - 760 * 86_400_000);

// ----- The numbers for the Analytics page -----

export type Row = { name: string; visitors: number; count: number };
export type Point = { day: string; visitors: number; views: number };
export type Numbers = { visitors: number; views: number; seconds: number; message: number; application: number; call: number; email: number; whatsapp: number };
const DAY = 86_400_000;

function numbers(first: string, last: string): Numbers {
  const kinds = Object.fromEntries(all<{ kind: string; n: number }>("SELECT kind, COUNT(*) AS n FROM hits WHERE day BETWEEN ? AND ? GROUP BY kind", first, last).map((r) => [r.kind, r.n]));
  const visitors = one<{ n: number }>("SELECT COUNT(DISTINCT visitor) AS n FROM hits WHERE day BETWEEN ? AND ? AND kind = 'view'", first, last)!.n;
  const seconds = one<{ n: number | null }>("SELECT AVG(s) AS n FROM (SELECT SUM(seconds) AS s FROM hits WHERE day BETWEEN ? AND ? AND kind = 'view' GROUP BY visitor HAVING s > 0)", first, last)!.n ?? 0;
  return { visitors, seconds: Math.round(seconds), views: kinds.view ?? 0, message: kinds.message ?? 0, application: kinds.application ?? 0, call: kinds.call ?? 0, email: kinds.email ?? 0, whatsapp: kinds.whatsapp ?? 0 };
}
export function report(days: number) {
  const now = Date.now(), last = dayOf(now), first = dayOf(now - (days - 1) * DAY);
  const list = (column: string, most: number, kind = "view") => all<Row>(`SELECT ${column} AS name, COUNT(DISTINCT visitor) AS visitors, COUNT(*) AS count FROM hits WHERE day BETWEEN ? AND ? AND kind = ? AND ${column} <> '' GROUP BY ${column} ORDER BY visitors DESC, count DESC LIMIT ?`, first, last, kind, most);
  const found = new Map(all<Point>("SELECT day, COUNT(DISTINCT visitor) AS visitors, COUNT(*) AS views FROM hits WHERE day BETWEEN ? AND ? AND kind = 'view' GROUP BY day", first, last).map((p) => [p.day, p]));
  const points = Array.from({ length: days }, (_, i) => dayOf(now - (days - 1 - i) * DAY)).map((day) => found.get(day) ?? { day, visitors: 0, views: 0 });
  const since = one<{ day: string | null }>("SELECT MIN(day) AS day FROM hits")!.day;
  const before = dayOf(now - (2 * days - 1) * DAY);
  return {
    first, last, points, since,
    now: numbers(first, last),
    // Only when the whole time before was counted, or the comparison would be wrong
    before: since && since <= before ? numbers(before, dayOf(now - days * DAY)) : null,
    live: one<{ n: number }>("SELECT COUNT(DISTINCT visitor) AS n FROM hits WHERE at > ?", now - 5 * 60_000)!.n,
    pages: list("path", 12), sources: list("source", 10), countries: list("country", 10), devices: list("device", 3), campaigns: list("campaign", 8), missing: list("path", 8, "missing"),
    leads: all<Row>("SELECT source AS name, COUNT(DISTINCT visitor) AS visitors, COUNT(*) AS count FROM hits WHERE day BETWEEN ? AND ? AND kind IN ('message', 'application', 'call', 'email', 'whatsapp') GROUP BY source ORDER BY count DESC LIMIT 8", first, last),
  };
}
export type Report = ReturnType<typeof report>;
export { db };
