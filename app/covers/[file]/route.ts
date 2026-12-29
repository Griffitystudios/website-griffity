import { coverFile } from "@/lib/covers/render";

/** Pictures that make themselves from the title, the logo and the screenshots */
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const found = await coverFile(file).catch((error) => { console.error("Cover failed:", file, error); return null; });
  if (!found) return new Response("Not found", { status: 404 });
  // An old address, for example in a page that someone still has open
  if ("moved" in found) return new Response(null, { status: 307, headers: { Location: found.moved, "Cache-Control": "no-store" } });
  return new Response(new Uint8Array(found.body), { headers: { "Content-Type": file.endsWith(".jpg") ? "image/jpeg" : "image/webp", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
}
