import { amberSvg, hasPose } from "@/lib/amber/draw";
import { isFestival } from "@/lib/festivals/dates";
import { festivalNow } from "@/lib/festivals/show";

/** /amber/sits.svg is Amber as she looks today: on a festival she is dressed for it. ?wear=holi shows another day. */
export async function GET(req: Request, { params }: { params: Promise<{ file: string }> }) {
  const name = (await params).file.replace(/\.svg$/, "");
  if (!hasPose(name)) return new Response("Not found", { status: 404 });
  const wear = new URL(req.url).searchParams.get("wear");
  return new Response(amberSvg(name, isFestival(wear) ? wear : festivalNow()?.key), { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=900, stale-while-revalidate=3600", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'" } });
}
