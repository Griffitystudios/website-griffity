import { currentUser } from "@/lib/admin/auth";
import { clientIp } from "@/lib/form-security";
import { isWebsitePage } from "@/lib/maintenance";
import { countAction, countTime, countView, isBot } from "@/lib/visits/count";

// In memory, like the limits of the forms: nobody can fill the disk with visits
const hits = new Map<string, { n: number; until: number }>();
function tooMany(request: Request) {
  const now = Date.now(), key = clientIp(request) ?? "unknown";
  if (hits.size > 5000) for (const [k, v] of hits) if (v.until < now) hits.delete(k);
  const h = hits.get(key);
  if (!h || h.until < now) { hits.set(key, { n: 1, until: now + 60_000 }); return false; }
  return ++h.n > (key === "unknown" ? 1200 : 120);
}
const done = () => new Response(null, { status: 204 });

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== request.headers.get("host")) return new Response(null, { status: 403 });
  if (!(Number(request.headers.get("content-length")) <= 2000)) return new Response(null, { status: 413 });
  if (isBot(request) || tooMany(request)) return done();
  const sent = await request.json().catch(() => null);
  if (!sent || typeof sent !== "object") return new Response(null, { status: 400 });
  if (sent.kind === "time") { countTime(sent); return done(); }
  const path = typeof sent.path === "string" ? sent.path.split(/[?#]/)[0].slice(0, 200) : "";
  if (!/^\/[^\s<>"\\]*$/.test(path) || !isWebsitePage(path)) return done();
  if (await currentUser()) return done(); // our own team is not a visitor
  if (sent.kind === "view") countView(request, sent, path.length > 1 ? path.replace(/\/+$/, "") || "/" : path);
  else if (sent.kind === "call" || sent.kind === "email" || sent.kind === "whatsapp") countAction(request, sent.kind, path);
  return done();
}
