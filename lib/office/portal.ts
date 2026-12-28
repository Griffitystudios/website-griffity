import "server-only";
import { hashPassword, levelOf, type User } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { log } from "@/lib/cms/db";
import { one, run } from "./db";
import { getClient } from "./work";

// One portal login per client. The office sets the password itself (no email is sent yet).
export type PortalAccount = { id: number; email: string; active: boolean; lastIn: number | null };

const emailOk = (value: string) => value.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export function portalAccountFor(user: User, clientId: number): PortalAccount | null {
  if (levelOf(user, "work") < 1 || !getClient(user, clientId)) return null;
  const row = one<{ id: number; email: string; active: number; last_in: number | null }>("SELECT id, email, active, last_in FROM portal_accounts WHERE client_id = ?", clientId);
  return row ? { id: row.id, email: row.email, active: row.active === 1, lastIn: row.last_in } : null;
}

/** Creates the login, or changes its email. An empty password keeps the current one; a new password signs the client out everywhere. */
export async function savePortalLogin(user: User, clientId: number, email: string, password: string) {
  if (levelOf(user, "work") < 2) throw new Problem("Your role does not allow this.");
  const client = getClient(user, clientId);
  if (!client) throw new Problem("This client was not found.");
  const address = email.trim().toLowerCase();
  if (!emailOk(address)) throw new Problem("Write a valid email for the client to sign in with.");
  if (one("SELECT 1 FROM portal_accounts WHERE email = ? AND client_id <> ?", address, clientId)) throw new Problem("Another client already uses this email.");
  const existing = one<{ id: number }>("SELECT id FROM portal_accounts WHERE client_id = ?", clientId);
  if (!existing && !password) throw new Problem("Write a password of at least 10 characters.");
  const hash = password ? await hashPassword(password) : null;
  if (existing) {
    run("UPDATE portal_accounts SET email = ?, password = COALESCE(?, password), active = 1 WHERE id = ?", address, hash, existing.id);
    if (hash) run("DELETE FROM portal_sessions WHERE account_id = ?", existing.id);
    log(user.name, `Changed the client portal login for ${client.name}${hash ? " and its password" : ""}`);
  } else {
    run("INSERT INTO portal_accounts (client_id, email, password, active, by, at) VALUES (?, ?, ?, 1, ?, ?)", clientId, address, hash, user.name, Date.now());
    log(user.name, `Made a client portal login for ${client.name}`);
  }
}

export function setPortalActive(user: User, clientId: number, active: boolean) {
  if (levelOf(user, "work") < 2) throw new Problem("Your role does not allow this.");
  const client = getClient(user, clientId);
  if (!client) throw new Problem("This client was not found.");
  const account = one<{ id: number }>("SELECT id FROM portal_accounts WHERE client_id = ?", clientId);
  if (!account) throw new Problem("This client has no portal login yet.");
  run("UPDATE portal_accounts SET active = ? WHERE id = ?", active ? 1 : 0, account.id);
  if (!active) run("DELETE FROM portal_sessions WHERE account_id = ?", account.id);
  log(user.name, `${active ? "Turned on" : "Turned off"} the client portal for ${client.name}`);
}
