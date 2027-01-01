import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import nodemailer from "nodemailer";
import type { User } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { dataDir, log } from "@/lib/cms/db";
import { all, one, run } from "./db";
import { activePeople, nameOf } from "./people";
import { hasRegards, signatureHtml, signaturePictures, signatureText, type Sign, type SignaturePicture } from "./signature";
import { getSetting, saveMailbox, text } from "./settings";

// The company's own addresses. Mail goes out through its mail company (Hostinger).

const host = process.env.MAIL_HOST || "smtp.hostinger.com";
const port = Number(process.env.MAIL_PORT) || 465;

export type Kind = "shared" | "personal" | "receipts";
/** Never holds the password. `own` has a mailbox of its own; the others are aliases of the main one. */
export type Sender = { id: number; address: string; kind: Kind; owner: number | null; ownerName: string; mailbox: string; own: boolean; ready: boolean; /** Name and phone in the signature */ title: string; phone: string };
export type SenderInput = { address: string; kind: Kind; owner: number | null; mailbox: string; password: string; title: string; phone: string };
export type Row = { id: number; address: string; kind: Kind; owner_id: number | null; mailbox: string; password: string; title: string; phone: string };

const rows = () => all<Row>("SELECT * FROM senders ORDER BY kind = 'personal', kind = 'receipts', id");
/** How an address signs in: its own mailbox, or the main one */
function login(r: Row) {
  if (r.password) return { user: r.mailbox || r.address, password: r.password };
  const main = getSetting("mailbox");
  return main.password ? { user: main.address, password: main.password } : null;
}
const show = (r: Row): Sender => ({ id: r.id, address: r.address, kind: r.kind, owner: r.owner_id, ownerName: nameOf(r.owner_id), mailbox: r.mailbox, own: Boolean(r.password), ready: login(r) !== null, title: r.title, phone: r.phone });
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

export const isEmail = (v: string) => v.length <= 160 && /^[^\s@,;<>"']+@[^\s@,;<>"']+\.[^\s@,;<>"']+$/.test(v);
/** One or a few addresses, with commas between them */
export function recipients(value: unknown, most = 5, needed = true) {
  const list = [...new Set(String(value ?? "").split(/[,;\n]/).map((v) => v.trim()).filter(Boolean))];
  if (!list.length && needed) throw new Problem("Write who the email goes to.");
  if (list.length > most) throw new Problem(`Send to ${most} addresses at most.`);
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
  if (kind === "receipts" && one("SELECT 1 FROM senders WHERE kind = 'receipts' AND id <> ?", id ?? -1)) throw new Problem("Another address already sends the automatic emails. Change that one first.");
  if (before && before.address === getSetting("mail").invoices && (address !== before.address || kind !== "shared")) throw new Problem("Invoices and receipts go out from this address. Choose another one for them first.");
  const password = String(input.password ?? "").trim();
  if (password.length > 200) throw new Problem("The password is too long.");
  if (password) await check(mailbox || address, password);
  const title = text(input.title, "Name in the signature", 60), phone = text(input.phone, "Phone", 40);
  // A password never moves along to another mailbox or another person
  const same = before && before.address === address && before.mailbox === mailbox && before.kind === kind && before.owner_id === owner;
  const locked = password ? close(password) : same ? before.password : "";
  if (id === null) run("INSERT INTO senders (address, kind, owner_id, mailbox, password, title, phone) VALUES (?, ?, ?, ?, ?, ?, ?)", address, kind, owner, mailbox, locked, title, phone);
  else run("UPDATE senders SET address = ?, kind = ?, owner_id = ?, mailbox = ?, password = ?, title = ?, phone = ? WHERE id = ?", address, kind, owner, mailbox, locked, title, phone, id);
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
  if (gone.address === getSetting("mail").invoices) throw new Problem("Invoices and receipts go out from this address. Choose another one for them first.");
  run("DELETE FROM senders WHERE id = ?", id);
  log(by, `Removed the sending address ${gone.address}`);
}

// ----- Sending -----

export const signOf = (r: Pick<Row, "title" | "address" | "phone" | "kind">): Sign => {
  const receipts = r.kind === "receipts";
  return { title: r.title || "Griffity Studios", mail: receipts ? getSetting("paper").email : r.address, phone: r.phone || getSetting("paper").phones.split(",")[0].trim(), receipts };
};
const pictures = path.join(process.cwd(), "public/images/signature");
export type Letter = { to: string[]; cc?: string[]; /** Their own copy. The company gets one too. */ ownCopy?: string; subject: string; /** Finished HTML and the same in plain text, without the signature */ html: string; text: string; files: { filename: string; content?: Buffer; path?: string; cid?: string; contentType?: string; contentDisposition?: "inline" | "attachment" }[]; /** A code for a member of the team: no copies */ private?: boolean; /** Amber is in the email already, so not in the signature */ noAmber?: boolean };
export const withTest = (subject: string) => (process.env.NEXT_PUBLIC_SITE_ENV === "test" ? `[TEST] ${subject}` : subject);
export const frame = (html: string) => `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#1b1b1b">${html}</div>`;

/** Sends one email with the signature of its address. Everything that leaves the office goes through here. */
export async function post(from: Row, mail: Letter): Promise<{ state: "sent" | "failed" | "unsure"; problem: string }> {
  const account = login(from);
  if (!account) throw new Problem("The mailbox has no password yet. An admin can add it under Settings → Email addresses.");
  const password = open(account.password);
  const sign = signOf(from);
  const look = { amber: !mail.noAmber, regards: !hasRegards(mail.text) };
  const everyone = [...mail.to, ...(mail.cc ?? [])];
  const copies = mail.private ? [] : [...new Set([getSetting("mail").bcc, mail.ownCopy ?? ""].filter((v) => v && !everyone.includes(v)))];
  let signedIn = false;
  try {
    const line = transport(account.user, password);
    await line.verify();
    signedIn = true;
    const info = await line.sendMail({
      from: { name: from.kind === "personal" ? `${nameOf(from.owner_id) || sign.title}, Griffity Studios` : "Griffity Studios", address: from.address },
      to: mail.to, cc: mail.cc, bcc: copies, subject: mail.subject, text: `${mail.text}\n\n${signatureText(sign, look)}`,
      html: `${frame(mail.html)}${signatureHtml(sign, (p) => `cid:sign-${p}@griffitystudios`, look)}`,
      attachments: [...mail.files, ...(Object.keys(signaturePictures) as SignaturePicture[]).filter((p) => look.amber || p !== "amber").map((p) => ({ filename: `${p}.png`, path: path.join(pictures, `${p}.png`), cid: `sign-${p}@griffitystudios`, contentType: "image/png", contentDisposition: "inline" as const }))],
    });
    // The copies can arrive while the client's address was refused
    const refused = (info.rejected as (string | { address: string })[]).map((r) => (typeof r === "string" ? r : r.address)).filter((r) => everyone.includes(r));
    if (refused.length) return { state: "failed", problem: `The mail server did not accept ${refused.join(", ")}.${refused.length < everyone.length ? " The others got it." : ""}` };
    return { state: "sent", problem: "" };
  } catch (error) {
    const e = error as MailError;
    console.error("Office mail failed:", e.code, e.command, e.responseCode);
    // The line broke in the middle, without a "no" from the mail server: it may have gone out
    return { state: signedIn && !e.responseCode ? "unsure" : "failed", problem: reason(error) };
  }
}

export type Out = { key: string; invoice: number; payment?: number; to: string[]; subject: string; body: string; /** The same words in the design with Amber, and which picture is in it */ card: { html: string; picture: "amber-letter" | "amber-invoice" }; file: { filename: string; content: Buffer } };
export type State = "sending" | "sent" | "failed" | "unsure" | "opened";
/** Sends one email and writes down what happened. The same press of the button never sends twice. */
async function deliver(user: User, from: Row, mail: Out): Promise<{ state: State; problem: string }> {
  if (!/^[\w-]{10,60}$/.test(mail.key)) throw new Problem("Reload the page and try again.");
  const known = one<{ state: State; problem: string }>("SELECT state, problem FROM mails WHERE key = ?", mail.key);
  if (known) return known;
  if (one("SELECT 1 FROM mails WHERE invoice_ref = ? AND payment_id IS ? AND state = 'sending' AND at > ?", mail.invoice, mail.payment ?? null, Date.now() - 120_000)) throw new Problem("It is being sent right now. Wait a moment.");
  if (!login(from)) throw new Problem("The mailbox has no password yet. An admin can add it under Settings → Email addresses.");
  const subject = withTest(mail.subject);
  const id = Number(run("INSERT INTO mails (key, invoice_ref, payment_id, way, sender_id, sender, recipient, subject, body, state, by, by_id, at) VALUES (?, ?, ?, 'email', ?, ?, ?, ?, ?, 'sending', ?, ?, ?)", mail.key, mail.invoice, mail.payment ?? null, from.id, from.address, mail.to.join(", "), subject, mail.body, user.name, user.id, Date.now()).lastInsertRowid);
  let result: { state: State; problem: string } = { state: "failed", problem: "The email could not be made." };
  try {
    result = await post(from, { to: mail.to, subject, text: mail.body, noAmber: true, html: mail.card.html, files: [{ ...mail.file, contentType: "application/pdf" }, { filename: `${mail.card.picture}.png`, path: path.join(pictures, `${mail.card.picture}.png`), cid: `${mail.card.picture}@griffitystudios`, contentType: "image/png", contentDisposition: "inline" }] });
  } finally {
    run("UPDATE mails SET state = ?, problem = ? WHERE id = ?", result.state, result.problem, id);
  }
  return result;
}

/** The address someone chose, when they may use it */
export const senderFor = (user: User, id: number) => rows().find((r) => r.id === id && usable(user, r));
/** Codes and other emails that nobody writes */
export const automaticSender = () => rows().find((r) => r.kind === "receipts" && login(r));
/** The one address for invoices and receipts */
export const invoiceSender = () => { const { invoices } = getSetting("mail"); return rows().find((r) => r.address === invoices && r.kind === "shared" && login(r)); };
/** An invoice or a receipt on its way to the client */
export function sendPaper(user: User, mail: Out) {
  const row = invoiceSender();
  if (!row) throw new Problem("The address for invoices and receipts cannot send yet. An admin sets it up under Settings → Email addresses.");
  return deliver(user, row, mail);
}
