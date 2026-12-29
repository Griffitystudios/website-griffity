import type { NextRequest } from "next/server";
import { limit, visitor } from "@/lib/admin/auth";
import { goodSerial, meet, readPunches } from "@/lib/office/machine";

// The address and answers are fixed by the makers of the machines (ADMS "push" protocol)
const say = (text: string, status = 200) => new Response(text, { status, headers: { "content-type": "text/plain", "cache-control": "no-store" } });
type Context = { params: Promise<{ what: string[] }> };

async function start(request: NextRequest, context: Context) {
  const serial = goodSerial(request.nextUrl.searchParams.get("SN"));
  const what = (await context.params).what.join("/").toLowerCase().replace(/\.aspx$/, "");
  const ip = await visitor();
  try { limit(`machine:${ip}`, 600, 5); } catch { return null; }
  return serial && ["cdata", "getrequest", "devicecmd", "registry", "ping"].includes(what) ? { serial, what, counts: meet(serial, ip) } : null;
}
export async function GET(request: NextRequest, context: Context) {
  const m = await start(request, context);
  if (!m) return say("Not found", 404);
  // First contact: which lists we want, and the time zone of Nepal in minutes
  if (m.what === "cdata") return say(`GET OPTION FROM: ${m.serial}\nATTLOGStamp=${m.counts ? "None" : "9999"}\nOPERLOGStamp=9999\nATTPHOTOStamp=9999\nErrorDelay=60\nDelay=20\nTransTimes=00:00;12:00\nTransInterval=1\nTransFlag=TransData AttLog\nTimeZone=345\nRealtime=1\nEncrypt=None\n`);
  return say("OK");
}
export async function POST(request: NextRequest, context: Context) {
  const m = await start(request, context);
  if (!m) return say("Not found", 404);
  if (Number(request.headers.get("content-length") ?? 0) > 2_000_000) return say("Too big", 413);
  if (m.what !== "cdata" || request.nextUrl.searchParams.get("table")?.toUpperCase() !== "ATTLOG") return say("OK");
  // Not approved yet: say no, so the machine keeps its list and sends it again later
  if (!m.counts) return say("Not approved", 403);
  return say(`OK: ${readPunches(m.serial, (await request.text()).slice(0, 2_000_000))}`);
}
