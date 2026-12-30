/** Opens the old homepage for this visit. It stays at "/", so every menu link in the old website keeps working. */
export function GET() {
  return new Response(null, { status: 303, headers: { Location: "/", "Set-Cookie": "old-site=1; Path=/; Max-Age=21600; HttpOnly; SameSite=Lax", "Cache-Control": "no-store" } });
}
