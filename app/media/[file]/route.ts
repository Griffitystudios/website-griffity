import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { uploadDir } from "@/lib/cms/db";

const types: Record<string, string> = { webp: "image/webp", svg: "image/svg+xml", mp4: "video/mp4" };

/** Files uploaded in the admin panel. Their names are random and never reused, so browsers may keep them for good. */
export async function GET(request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const match = /^[\w-]{8,40}\.(webp|svg|mp4)$/.exec(file);
  const full = match && path.join(uploadDir, file);
  const info = full ? await stat(full).catch(() => null) : null;
  if (!full || !info) return new Response("Not found", { status: 404 });

  const headers = new Headers({
    "Content-Type": types[match[1]],
    "Cache-Control": "public, max-age=31536000, immutable",
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
    // An uploaded SVG can never run code, even when someone opens it directly
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
  });
  let [start, end, status] = [0, info.size - 1, 200];
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  if (range && (range[1] || range[2])) {
    start = range[1] ? Number(range[1]) : Math.max(0, info.size - Number(range[2]));
    if (range[1] && range[2]) end = Math.min(end, Number(range[2]));
    if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${info.size}` } });
    status = 206;
    headers.set("Content-Range", `bytes ${start}-${end}/${info.size}`);
  }
  headers.set("Content-Length", String(end - start + 1));
  return new Response(Readable.toWeb(createReadStream(full, { start, end })) as ReadableStream, { status, headers });
}
