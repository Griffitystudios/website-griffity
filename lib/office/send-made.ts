import type { Made } from "./custom-codes";

export function sendMade(made: Made | null, look: boolean) {
  if (!made) return new Response("This file was not found.", { status: 404 });
  const plain = made.name.replace(/[^\x20-\x7e]|["\\%]/g, "_"), precise = encodeURIComponent(made.name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return new Response(new Uint8Array(made.data), { headers: { "Content-Type": made.type, "Content-Disposition": `${look ? "inline" : "attachment"}; filename="${plain}"; filename*=UTF-8''${precise}`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex, nofollow" } });
}
