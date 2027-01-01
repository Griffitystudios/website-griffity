import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { limit, samePassword, visitor } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { one, run } from "@/lib/office/db";

// Client sign-in for the portal. Its cookie is separate from the office cookie, so the two never share a session.
const cookieName = "griffity_portal";
const days = 14;
const digest = (token: string) => createHash("sha256").update(token).digest("hex");

export type Portal = { account: number; clientId: number; clientName: string; /** Who we write to there, for a hello */ contact: string; email: string };

export async function portalSignIn(email: string, password: string) {
  const address = email.trim().toLowerCase();
  limit(`portal-ip:${await visitor()}`, 30, 15);
  limit(`portal-mail:${address}`, 10, 15);
  const account = one<{ id: number; client_id: number; password: string; active: number }>("SELECT id, client_id, password, active FROM portal_accounts WHERE email = ?", address);
  const same = await samePassword(password, account?.password ?? null);
  if (!account || account.active !== 1 || !same) throw new Problem("That email or password is not right.");
  const now = Date.now();
  run("DELETE FROM portal_sessions WHERE until < ?", now);
  const token = randomBytes(32).toString("base64url");
  run("INSERT INTO portal_sessions (token, account_id, until, at) VALUES (?, ?, ?, ?)", digest(token), account.id, now + days * 86_400_000, now);
  run("UPDATE portal_accounts SET last_in = ? WHERE id = ?", now, account.id);
  (await cookies()).set(cookieName, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: days * 86_400 });
}

export async function portalAccount(): Promise<Portal | null> {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token) return null;
  return one<Portal>(
    "SELECT a.id AS account, a.client_id AS clientId, c.name AS clientName, c.contact, a.email FROM portal_sessions s JOIN portal_accounts a ON a.id = s.account_id JOIN clients c ON c.id = a.client_id WHERE s.token = ? AND s.until > ? AND a.active = 1",
    digest(token), Date.now(),
  ) ?? null;
}

export async function portalSignOut() {
  const jar = await cookies();
  const token = jar.get(cookieName)?.value;
  if (token) run("DELETE FROM portal_sessions WHERE token = ?", digest(token));
  jar.delete(cookieName);
}
