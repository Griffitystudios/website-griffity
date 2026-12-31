import "server-only";
import { randomBytes } from "node:crypto";
import { rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { levelOf, type User } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { all as people, log, privateDir } from "@/lib/cms/db";
import type { Permissions } from "@/lib/cms/schema";
import { errorResponse, sendFormMail, type FormMail } from "@/lib/form-security";
import { countAction } from "@/lib/visits/count";
import { all, one, run, together } from "./db";
import { CV_MONTHS, states, type InboxItem, type InboxKind, type InboxLine } from "./inbox-words";
import { notify } from "./notices";
import { getClient, saveClient } from "./work";

// What visitors send with the forms of the website. It is saved here first, then emailed to the company as before,
// so nothing is lost when the email does not go.

const section = (kind: InboxKind) => (kind === "message" ? "messages" : "applications");
export type Incoming = { kind: InboxKind; name: string; email: string; phone: string; subject: string; body: string; link?: string; file?: { filename: string; content: Buffer } | null };

function save(x: Incoming) {
  const file = x.file ? randomBytes(18).toString("base64url") : null;
  if (file) writeFileSync(path.join(privateDir, file), x.file!.content, { flag: "wx" });
  try {
    return together(() => {
      const now = Date.now();
      if (file) run("INSERT INTO files (id, name, size, by, by_id, at) VALUES (?, ?, ?, 'Website', 0, ?)", file, x.file!.filename, x.file!.content.length, now);
      return Number(run("INSERT INTO inbox (kind, at, name, email, phone, subject, body, link, file_id, file_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", x.kind, now, x.name, x.email, x.phone, x.subject, x.body, x.link ?? "", file, x.file?.filename ?? "").lastInsertRowid);
    });
  } catch (error) {
    if (file) rmSync(path.join(privateDir, file), { force: true });
    throw error;
  }
}
function tell(kind: InboxKind, id: number, text: string) {
  const who = people<{ id: number; admin: number; permissions: string }>("SELECT u.id, r.admin, r.permissions FROM users u JOIN roles r ON r.id = u.role_id WHERE u.active = 1").filter((u) => u.admin || ((JSON.parse(u.permissions) as Permissions)[section(kind)] ?? 0) > 0);
  notify(who.map((u) => u.id), null, text, `/office/${section(kind)}/${id}`);
}

/** The visitor sees an error only when it could neither be saved nor emailed. */
export async function receive(request: Request, x: Incoming, mail: FormMail, from?: string, to?: string) {
  let id: number | null = null;
  try {
    id = save(x);
    tell(x.kind, id, x.kind === "message" ? `New message from ${x.name}` : `${x.name} applied for ${x.subject}`);
  } catch (error) {
    console.error("A form could not be saved in the office:", error);
  }
  try {
    await sendFormMail(mail, from, to);
    if (id) run("UPDATE inbox SET mail = 'sent' WHERE id = ?", id);
  } catch (error) {
    if (!id) return errorResponse(error);
    console.error("A form was saved in the office, but its email did not go:", error);
    run("UPDATE inbox SET mail = 'failed' WHERE id = ?", id);
  }
  countAction(request, x.kind, "");
  return Response.json({ success: true });
}

// ----- In the office -----

type Row = Omit<InboxItem, "start" | "file" | "client" | "fileGone"> & { fileId: string | null; clientId: number | null };
const SIZE = 30;
const like = (text: string) => `%${text.replace(/[\\%_]/g, "\\$&")}%`;
export function listInbox(kind: InboxKind, state: string, search: string, page: number) {
  const rows = all<Omit<InboxLine, "file"> & { file: string }>(`SELECT id, at, name, email, subject, substr(body, 1, 160) AS start, state, file_name AS file FROM inbox WHERE kind = ? AND (? = '' OR state = ?) AND (? = '' OR name || ' ' || email || ' ' || phone || ' ' || subject || ' ' || body LIKE ? ESCAPE '\\') ORDER BY id DESC LIMIT ? OFFSET ?`, kind, state, state, search, like(search), SIZE + 1, (page - 1) * SIZE);
  return { list: rows.slice(0, SIZE).map((r): InboxLine => ({ ...r, start: r.start.replace(/\s+/g, " "), file: Boolean(r.file) })), more: rows.length > SIZE };
}
export const newOnes = (kind: InboxKind) => one<{ n: number }>("SELECT COUNT(*) AS n FROM inbox WHERE kind = ? AND state = 'New'", kind)!.n;
export const inboxCounts = (kind: InboxKind) => Object.fromEntries(all<{ state: string; n: number }>("SELECT state, COUNT(*) AS n FROM inbox WHERE kind = ? GROUP BY state", kind).map((r) => [r.state, r.n]));

const row = (kind: InboxKind, id: number) => one<Row>("SELECT id, kind, at, name, email, phone, subject, body, link, state, note, file_id AS fileId, file_name AS fileName, mail, client_id AS clientId, changed FROM inbox WHERE id = ? AND kind = ?", id, kind);
export function getInbox(user: User, kind: InboxKind, id: number): InboxItem | null {
  const r = row(kind, id);
  if (!r) return null;
  const { fileId, clientId, ...rest } = r;
  const client = clientId === null ? null : getClient(user, clientId);
  return { ...rest, start: "", file: Boolean(fileId), fileGone: Boolean(r.fileName && !fileId), client: client && { id: client.id, name: client.name } };
}
export function changeInbox(user: User, kind: InboxKind, id: number, input: { state: string; note: string }) {
  const r = row(kind, id);
  if (!r) throw new Problem("This was deleted by someone else.");
  const state = String(input.state), note = String(input.note ?? "").trim();
  if (!(states[kind] as readonly string[]).includes(state)) throw new Problem("Choose one of the list.");
  if (note.length > 3000) throw new Problem("The note is too long.");
  run("UPDATE inbox SET state = ?, note = ?, changed = ? WHERE id = ?", state, note, state === r.state ? r.changed : user.name, id);
}
function dropFile(id: number, file: string | null) {
  if (!file) return;
  together(() => { run("UPDATE inbox SET file_id = NULL WHERE id = ?", id); run("DELETE FROM files WHERE id = ?", file); });
  rmSync(path.join(privateDir, file), { force: true });
}
export function deleteInbox(user: User, kind: InboxKind, id: number) {
  const r = row(kind, id);
  if (!r) return;
  dropFile(id, r.fileId);
  run("DELETE FROM inbox WHERE id = ?", id);
  run("DELETE FROM notices WHERE href = ?", `/office/${section(kind)}/${id}`);
  log(user.name, kind === "message" ? `Deleted a website message from ${r.name}` : `Deleted the application of ${r.name}`);
}
/** One press makes the client from the message, or finds the one with the same email. */
export function clientFrom(user: User, id: number): number {
  const r = row("message", id);
  if (!r) throw new Problem("This was deleted by someone else.");
  if (levelOf(user, "work") < 1) throw new Problem("Your role cannot add clients.");
  const known = r.clientId ?? one<{ id: number }>("SELECT id FROM clients WHERE email = ? COLLATE NOCASE AND email <> '' ORDER BY id LIMIT 1", r.email)?.id;
  if (known && one("SELECT 1 FROM clients WHERE id = ?", known)) {
    if (!getClient(user, known)) throw new Problem("This client is already in another department.");
    run("UPDATE inbox SET client_id = ? WHERE id = ?", known, id);
    return known;
  }
  const department = user.department ?? one<{ id: number }>("SELECT id FROM departments WHERE active = 1 ORDER BY id LIMIT 1")?.id;
  const made = saveClient(user, null, { name: r.name.length < 2 ? `${r.name} (client)` : r.name.slice(0, 160), contact: r.name.slice(0, 120), email: r.email.slice(0, 160), phone: r.phone.slice(0, 60), address: "", pan: "", notes: "From the website form.", department });
  run("UPDATE inbox SET client_id = ? WHERE id = ?", made, id);
  return made;
}
export const inboxFile = (kind: InboxKind, id: number) => one<{ id: string; name: string }>("SELECT f.id, f.name FROM inbox i JOIN files f ON f.id = i.file_id WHERE i.id = ? AND i.kind = ?", id, kind) ?? null;

/** CVs hold private details, so they go after a year. */
export function dropOldCvs(now = new Date()) {
  const limit = new Date(now);
  limit.setMonth(limit.getMonth() - CV_MONTHS);
  for (const r of all<{ id: number; file: string }>("SELECT id, file_id AS file FROM inbox WHERE kind = 'application' AND file_id IS NOT NULL AND at < ?", limit.getTime())) dropFile(r.id, r.file);
}
