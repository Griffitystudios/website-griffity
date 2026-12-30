import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import nodemailer from "nodemailer";
import type { User } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { dataDir, log } from "@/lib/cms/db";
import { escapeHtml } from "@/lib/form-security";
import { all, one, run } from "./db";
import { activePeople, nameOf } from "./people";
import { getSetting, saveMailbox, text } from "./settings";

// The company's own addresses. Mail goes out through its mail company (Hostinger).

const host = process.env.MAIL_HOST || "smtp.hostinger.com";
const port = Number(process.env.MAIL_PORT) || 465;

export type Kind = "shared" | "personal" | "receipts";
/** Never holds the password. `own` has a mailbox of its own; the others are aliases of the main one. */
export type Sender = { id: number; address: string; kind: Kind; owner: number | null; ownerName: string; mailbox: string; own: boolean; ready: boolean };
export type SenderInput = { address: string; kind: Kind; owner: number | null; mailbox: string; password: string };
type Row = { id: number; address: string; kind: Kind; owner_id: number | null; mailbox: string; password: string };

const rows = () => all<Row>("SELECT * FROM senders ORDER BY kind = 'personal', kind = 'receipts', id");
/** How an address signs in: its own mailbox, or the main one */
function login(r: Row) {
  if (r.password) return { user: r.mailbox || r.address, password: r.password };
  const main = getSetting("mailbox");
  return main.password ? { user: main.address, password: main.password } : null;
}
const show = (r: Row): Sender => ({ id: r.id, address: r.address, kind: r.kind, owner: r.owner_id, ownerName: nameOf(r.owner_id), mailbox: r.mailbox, own: Boolean(r.password), ready: login(r) !== null });
export const listSenders = () => rows().map(show);
/** A personal address is only for its owner, also not for admins */
const usable = (user: User, r: Row) => r.kind === "shared" || (r.kind === "personal" && r.owner_id === user.id);
export const sendersFor = (user: User) => rows().filter((r) => usable(user, r) && login(r)).map(show);

// Passwords are stored locked. The key is a file beside the database, so a copy of the database alone opens nothing.
const keyFile = path.join(dataDir, "mail.key");
function key() {
  if (!existsSync(keyFile)) writeFileSync(keyFile, randomBytes(32), { mode: 0o600, flag: "wx" });
  return readFileSync(keyFile);
}
function close(value: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  return Buffer.concat([iv, c.update(value, "utf8"), c.final(), c.getAuthTag()]).toString("base64");
}
function open(value: string) {
  try {
    const b = Buffer.from(value, "base64");
    const d = createDecipheriv("aes-256-gcm", key(), b.subarray(0, 12));
    d.setAuthTag(b.subarray(-16));
    return Buffer.concat([d.update(b.subarray(12, -16)), d.final()]).toString("utf8");
  } catch {
    throw new Problem("The password of this address has to be typed again, under Settings.");
  }
}

const local = ["127.0.0.1", "localhost"].includes(host);
const transport = (user: string, pass: string) => nodemailer.createTransport({ host, port, secure: port === 465, requireTLS: port !== 465 && !local, auth: { user, pass }, connectionTimeout: 15_000, greetingTimeout: 15_000, socketTimeout: 45_000 });
type MailError = Error & { code?: string; command?: string; responseCode?: number };
function reason(error: unknown) {
  const e = error as MailError;
  if (e.code === "EAUTH" || e.responseCode === 535) return "The mail server did not accept the password of this address.";
  if (e.code === "EENVELOPE") return e.responseCode === 553 ? "This address may not send from that mailbox." : "The mail server did not accept one of the addresses.";
  if (["ECONNECTION", "ESOCKET", "EDNS", "ETIMEDOUT", "ECONNREFUSED", "ENOTFOUND"].includes(e.code ?? "")) return "The mail server could not be reached.";
  return "The mail server did not take the email.";
}

const isEmail = (v: string) => v.length <= 160 && /^[^\s@,;<>"']+@[^\s@,;<>"']+\.[^\s@,;<>"']+$/.test(v);
/** One or a few addresses, with commas between them */
export function recipients(value: unknown) {
  const list = [...new Set(String(value ?? "").split(/[,;]/).map((v) => v.trim()).filter(Boolean))];
  if (!list.length) throw new Problem("Write the client's email address.");
  if (list.length > 5) throw new Problem("Send to five addresses at most.");
  const bad = list.find((v) => !isEmail(v));
  if (bad) throw new Problem(`Check the email address “${bad.slice(0, 80)}”.`);
  return list;
}

async function check(mailbox: string, password: string) {
  try {
    await transport(mailbox, password).verify();
  } catch (error) {
    console.error("Mail check failed:", (error as MailError).code, (error as MailError).responseCode);
    throw new Problem(`${reason(error)} It was not saved.`);
  }
}

export async function saveSender(id: number | null, input: SenderInput, by: string) {
  const address = text(input.address, "Address", 160).toLowerCase();
  if (!isEmail(address)) throw new Problem("Check the email address.");
  const mailbox = text(input.mailbox, "Mailbox", 160).toLowerCase();
  if (mailbox && !isEmail(mailbox)) throw new Problem("Check the address of the mailbox.");
  const kind = (["shared", "personal", "receipts"] as Kind[]).find((k) => k === input.kind) ?? "shared";
  const owner = kind === "personal" ? (activePeople().find((p) => p.id === Number(input.owner))?.id ?? null) : null;
  const before = id === null ? undefined : one<Row>("SELECT * FROM senders WHERE id = ?", id);
  if (id !== null && !before) throw new Problem("This address was not found.");
  if (one("SELECT 1 FROM senders WHERE address = ? AND id <> ?", address, id ?? -1)) throw new Problem("This address is already in the list.");
  if (kind === "receipts" && one("SELECT 1 FROM senders WHERE kind = 'receipts' AND id <> ?", id ?? -1)) throw new Problem("Another address already sends the receipts. Change that one first.");
  const password = String(input.password ?? "").trim();
  if (password.length > 200) throw new Problem("The password is too long.");
  if (password) await check(mailbox || address, password);
  // A password never moves along to another mailbox or another person
  const same = before && before.address === address && before.mailbox === mailbox && before.kind === kind && before.owner_id === owner;
  const locked = password ? close(password) : same ? before.password : "";
  if (id === null) run("INSERT INTO senders (address, kind, owner_id, mailbox, password) VALUES (?, ?, ?, ?, ?)", address, kind, owner, mailbox, locked);
  else run("UPDATE senders SET address = ?, kind = ?, owner_id = ?, mailbox = ?, password = ? WHERE id = ?", address, kind, owner, mailbox, locked, id);
  log(by, `Saved the sending address ${address}${owner ? ` for ${nameOf(owner)}` : ""}${password ? " with a new password" : ""}`);
}
export async function savePasswordOfMailbox(input: { address: string; password: string }, by: string) {
  const address = text(input.address, "Mailbox", 160).toLowerCase();
  if (!isEmail(address)) throw new Problem("Check the address of the mailbox.");
  const password = String(input.password ?? "").trim();
  if (!password || password.length > 200) throw new Problem("Type the password of the mailbox.");
  await check(address, password);
  saveMailbox({ address, password: close(password) }, by);
  log(by, `Saved the mailbox ${address} with a new password`);
}
/** Without the password */
export const mainMailbox = () => { const { address, password } = getSetting("mailbox"); return { address, ready: Boolean(password) }; };
export function removeSender(id: number, by: string) {
  const gone = one<Row>("SELECT * FROM senders WHERE id = ?", id);
  if (!gone) throw new Problem("This address was not found.");
  run("DELETE FROM senders WHERE id = ?", id);
  log(by, `Removed the sending address ${gone.address}`);
}

// ----- Sending -----

export type Out = { key: string; invoice: number; payment?: number; to: string[]; subject: string; body: string; file: { filename: string; content: Buffer } };
export type State = "sending" | "sent" | "failed" | "unsure" | "opened";
/** Sends one email and writes down what happened. The same press of the button never sends twice. */
async function deliver(user: User, from: Row, mail: Out): Promise<{ state: State; problem: string }> {
  if (!/^[\w-]{10,60}$/.test(mail.key)) throw new Problem("Reload the page and try again.");
  const known = one<{ state: State; problem: string }>("SELECT state, problem FROM mails WHERE key = ?", mail.key);
  if (known) return known;
  if (one("SELECT 1 FROM mails WHERE invoice_ref = ? AND payment_id IS ? AND state = 'sending' AND at > ?", mail.invoice, mail.payment ?? null, Date.now() - 120_000)) throw new Problem("It is being sent right now. Wait a moment.");
  const account = login(from);
  if (!account) throw new Problem("The mailbox has no password yet. An admin can add it under Settings → Email addresses.");
  const password = open(account.password);
  const subject = process.env.NEXT_PUBLIC_SITE_ENV === "test" ? `[TEST] ${mail.subject}` : mail.subject;
  const id = Number(run("INSERT INTO mails (key, invoice_ref, payment_id, way, sender_id, sender, recipient, subject, body, state, by, by_id, at) VALUES (?, ?, ?, 'email', ?, ?, ?, ?, ?, 'sending', ?, ?, ?)", mail.key, mail.invoice, mail.payment ?? null, from.id, from.address, mail.to.join(", "), subject, mail.body, user.name, user.id, Date.now()).lastInsertRowid);
  let state: State = "sent", problem = "", signedIn = false;
  try {
    const line = transport(account.user, password);
    await line.verify();
    signedIn = true;
    const info = await line.sendMail({
      from: { name: from.kind === "personal" ? `${nameOf(from.owner_id)}, Griffity Studios` : "Griffity Studios", address: from.address },
      to: mail.to, bcc: getSetting("mail").bcc, subject, text: mail.body,
      html: `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#1b1b1b">${escapeHtml(mail.body).replace(/\r?\n/g, "<br>")}</div>`,
      attachments: [{ ...mail.file, contentType: "application/pdf" }],
    });
    // The copy can arrive while the client's address was refused
    const refused = (info.rejected as (string | { address: string })[]).map((r) => (typeof r === "string" ? r : r.address)).filter((r) => mail.to.includes(r));
    if (refused.length) { state = "failed"; problem = `The mail server did not accept ${refused.join(", ")}.`; }
  } catch (error) {
    const e = error as MailError;
    console.error("Office mail failed:", e.code, e.command, e.responseCode);
    // The line broke in the middle, without a "no" from the mail server: it may have gone out
    state = signedIn && !e.responseCode ? "unsure" : "failed";
    problem = reason(error);
  }
  run("UPDATE mails SET state = ?, problem = ? WHERE id = ?", state, problem, id);
  return { state, problem };
}

export function sendFrom(user: User, sender: number, mail: Out) {
  const row = rows().find((r) => r.id === sender && usable(user, r));
  if (!row) throw new Problem("Choose the address it is sent from.");
  return deliver(user, row, mail);
}
export const receiptSender = () => rows().find((r) => r.kind === "receipts" && login(r));
export function sendReceiptMail(user: User, mail: Out) {
  const row = receiptSender();
  if (!row) throw new Problem("No address sends receipts yet, or the mailbox has no password. An admin can add it under Settings.");
  return deliver(user, row, mail);
}
