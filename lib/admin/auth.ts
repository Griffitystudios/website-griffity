import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { Problem } from "@/lib/cms/clean";
import { one, run, secret } from "@/lib/cms/db";
import { sections, type Level, type Permissions, type SectionKey } from "@/lib/cms/schema";
import { getSetting } from "@/lib/office/settings";

const COOKIE = "griffity_admin";
const DAY = 86_400_000;
const STAY = 14 * DAY;
const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export type User = { id: number; name: string; email: string; role: string; admin: boolean; permissions: Permissions; department: number | null; codeOn: boolean; /** The phone code is needed for everyone, and this person has not set it up yet */ mustSetCode: boolean };

// ----- Passwords -----

const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((done, fail) => scrypt(password.normalize("NFKC"), salt, 64, { N: 2 ** 16, r: 8, p: 1, maxmem: 128 * 2 ** 20 }, (e, key) => (e ? fail(e) : done(key))));

export async function hashPassword(password: string) {
  if (password.length < 10) throw new Problem("Use at least 10 letters or numbers.");
  if (password.length > 200) throw new Problem("This password is too long.");
  const salt = randomBytes(16);
  return `${salt.toString("base64")}.${(await derive(password, salt)).toString("base64")}`;
}

export async function samePassword(password: string, stored: string | null) {
  // Takes the same time when the account does not exist, so nobody can find out which emails do
  const [salt, key] = (stored ?? `${"A".repeat(22)}==.${"A".repeat(86)}==`).split(".").map((part) => Buffer.from(part, "base64"));
  const same = timingSafeEqual(await derive(password.slice(0, 200), salt), key);
  return same && stored !== null;
}

// ----- Slowing down guesses. In memory, so it resets when the server restarts. -----

const tries = new Map<string, { count: number; until: number }>();
export async function visitor() {
  const h = await headers();
  return h.get("x-real-ip")?.trim() || h.get("x-forwarded-for")?.split(",").pop()?.trim() || "unknown";
}
export function limit(key: string, most: number, minutes: number) {
  const now = Date.now();
  if (tries.size > 5000) for (const [k, v] of tries) if (v.until < now) tries.delete(k);
  const entry = tries.get(key);
  if (!entry || entry.until < now) tries.set(key, { count: 1, until: now + minutes * 60_000 });
  else if (++entry.count > most) throw new Problem(`Too many tries. Wait ${minutes} minutes and try again.`);
}
export const forgetTries = (key: string) => tries.delete(key);

// ----- Signing in and out -----

/** Returns false when the phone code is still needed. */
export async function startSession(userId: number, codeChecked = false): Promise<boolean> {
  const waiting = !codeChecked && one<{ code_on: number }>("SELECT code_on FROM users WHERE id = ?", userId)?.code_on === 1;
  await endSession();
  const token = secret();
  run("DELETE FROM sessions WHERE expires_at < ?", Date.now());
  run("INSERT INTO sessions (id, user_id, expires_at, waiting) VALUES (?, ?, ?, ?)", hash(token), userId, Date.now() + (waiting ? 10 * 60_000 : STAY), waiting ? 1 : 0);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: STAY / 1000 });
  return !waiting;
}

/** Someone whose password was right, but who still has to type the phone code. */
export async function waitingUser() {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? one<{ id: number; name: string }>("SELECT u.id, u.name FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ? AND s.expires_at > ? AND s.waiting = 1 AND u.active = 1", hash(token), Date.now()) : undefined;
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) run("DELETE FROM sessions WHERE id = ?", hash(token));
  jar.delete(COOKIE);
}

/** Signs a person out everywhere, or everywhere except here. */
export async function endOtherSessions(userId: number, keepThis = false) {
  const token = keepThis ? (await cookies()).get(COOKIE)?.value : undefined;
  run("DELETE FROM sessions WHERE user_id = ? AND id <> ?", userId, token ? hash(token) : "");
}

export const currentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const row = one<{ id: number; name: string; email: string; role: string; admin: number; permissions: string; last_seen: number | null; department_id: number | null; code_on: number }>(
    `SELECT u.id, u.name, u.email, u.last_seen, u.department_id, u.code_on, r.name AS role, r.admin, r.permissions FROM sessions s JOIN users u ON u.id = s.user_id JOIN roles r ON r.id = u.role_id WHERE s.id = ? AND s.expires_at > ? AND s.waiting = 0 AND u.active = 1`,
    hash(token), Date.now()
  );
  if (!row) return null;
  if (!row.last_seen || Date.now() - row.last_seen > 5 * 60_000) run("UPDATE users SET last_seen = ? WHERE id = ?", Date.now(), row.id);
  return { id: row.id, name: row.name, email: row.email, role: row.role, admin: row.admin === 1, permissions: JSON.parse(row.permissions), department: row.department_id, codeOn: row.code_on === 1, mustSetCode: row.code_on !== 1 && getSetting("security").codeForAll };
});

/** The first super admin. Nobody else can change, turn off or remove this account, or make another super admin. */
export const mainAdmin = () => one<{ id: number | null }>("SELECT MIN(u.id) AS id FROM users u JOIN roles r ON r.id = u.role_id WHERE r.admin = 1 AND u.active = 1")?.id ?? null;

export const levelOf = (user: User, section: SectionKey): Level => (user.admin ? 3 : (user.permissions[section] ?? 0));

/** Can use at least one part of the website section */
export const usesWebsite = (user: User) => sections.some((s) => s.group === "Website" && levelOf(user, s.key) > 0);

/** For pages: sends people to the sign-in page, or back to the start when they may not see this. */
export async function requireUser(section?: SectionKey, level: Level = 1): Promise<User> {
  const user = await currentUser();
  if (!user) redirect("/office/login");
  if (user.mustSetCode) redirect("/office/phone-code");
  if (section && levelOf(user, section) < level) redirect("/office");
  return user;
}
export async function requireAdmin(): Promise<User> {
  const user = await requireUser();
  if (!user.admin) redirect("/office");
  return user;
}

/** For actions: stops with a message. Every action calls this first. */
export async function mustBeAllowed(section: SectionKey | "admin" | null, level: Level = 1): Promise<User> {
  const user = await currentUser();
  if (!user) throw new Problem("You are signed out. Open the sign-in page in a new tab, sign in, then try again here.");
  if (user.mustSetCode) throw new Problem("Set up your phone code first.");
  if (section === "admin" ? !user.admin : section !== null && levelOf(user, section) < level) throw new Problem("Your role does not allow this.");
  return user;
}

// ----- Links to choose a password (invitations and forgotten passwords) -----

export function passwordLink(userId: number) {
  const token = secret();
  run("DELETE FROM password_links WHERE user_id = ? OR expires_at < ?", userId, Date.now());
  run("INSERT INTO password_links (id, user_id, expires_at) VALUES (?, ?, ?)", hash(token), userId, Date.now() + 3 * DAY);
  return `/office/password/${token}`;
}
export const linkOwner = (token: string) =>
  one<{ id: number; name: string; email: string }>("SELECT u.id, u.name, u.email FROM password_links l JOIN users u ON u.id = l.user_id WHERE l.id = ? AND l.expires_at > ? AND u.active = 1", hash(token), Date.now());
