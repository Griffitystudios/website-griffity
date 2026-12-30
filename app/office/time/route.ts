export const dynamic = "force-dynamic";
/** For the clock on the start page */
export const GET = () => Response.json({ now: Date.now() }, { headers: { "Cache-Control": "no-store" } });
