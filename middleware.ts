import { createHash } from "node:crypto";
import path from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { NextResponse, type NextRequest } from "next/server";
import { isClosed, isWebsitePage, open, untilTime, type Maintenance } from "@/lib/maintenance";

// Closes the website for visitors while maintenance is on in /office. Only reads; the switch itself is in lib/office/settings.ts.

const store = globalThis as unknown as { griffityLook?: Record<string, DatabaseSync> };
function look(file: string, sql: string, ...values: (string | number)[]) {
  const known = (store.griffityLook ??= {});
  if (!known[file]) {
    const { DatabaseSync } = process.getBuiltinModule("node:sqlite");
    known[file] = new DatabaseSync(path.join(process.env.DATA_DIR || path.join(process.cwd(), "data"), file), { readOnly: true });
  }
  return known[file].prepare(sql).get(...values);
}

/** Super admins still see the website, to check it before it opens again. The cookie is the one from lib/admin/auth.ts. */
function isAdmin(token: string | undefined) {
  return Boolean(token && look("griffity.db", "SELECT 1 FROM sessions s JOIN users u ON u.id = s.user_id JOIN roles r ON r.id = u.role_id WHERE s.id = ? AND s.expires_at > ? AND s.waiting = 0 AND u.active = 1 AND r.admin = 1", createHash("sha256").update(token).digest("hex"), Date.now()));
}

export function middleware(request: NextRequest) {
  if (!isWebsitePage(request.nextUrl.pathname)) return NextResponse.next();
  try {
    const row = look("office.db", "SELECT data FROM settings WHERE key = 'maintenance'") as { data: string } | undefined;
    const state: Maintenance = { ...open, ...(row && JSON.parse(row.data)) };
    if (!isClosed(state) || isAdmin(request.cookies.get("griffity_admin")?.value)) return NextResponse.next();
    const left = state.until ? Math.ceil((untilTime(state.until) - Date.now()) / 1000) : 0;
    // 503 tells Google that this is short, so the pages keep their place in the results
    return NextResponse.rewrite(new URL("/maintenance", request.url), { status: 503, headers: { "Retry-After": String(left > 0 ? left : 3600), "Cache-Control": "no-store" } });
  } catch (error) {
    // A problem here must never close the website
    console.error("Maintenance could not be read:", error);
    return NextResponse.next();
  }
}

// The office and the portal must stay out of this list: Next.js cuts every upload that passes here at 10 MB.
export const config = { runtime: "nodejs", matcher: ["/((?!(?:_next|office|admin|portal|check|a|A|share|door|iclock|api|media|images|video|logos|covers)(?:/|$)).*)"] };
