import "server-only";
import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { existsSync, rmSync } from "node:fs";
import { copyFile } from "node:fs/promises";
import path from "node:path";
import sanitizeHtml from "sanitize-html";
import { levelOf, type User } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { log, privateDir } from "@/lib/cms/db";
import { all, one, run, together } from "./db";
import { privateTypes } from "./letter-templates";
import { fileFor } from "./downloads";
import { isEmail, post, automaticSender, recipients, senderFor, sendersFor, signOf, withTest } from "./mailer";
import { signatureHtml } from "./signature";
import { getSetting } from "./settings";
import { listClients } from "./work";

// Emails written in the office. Everyone sees their own; level 2 also what was sent from shared addresses.

export const MAX_MB = 15;
export const DAYS = 90;
const MB = 1024 ** 2;

export type EmailState = "draft" | "sending" | "sent" | "failed" | "unsure";
export type EmailFile = { id: number; name: string; size: number; /** Shown inside the text */ inside: boolean; here: boolean };
type Row = { id: number; state: EmailState; sender_id: number | null; sender: string; shared: number; recipients: string; cc: string; own_copy: string; subject: string; html: string; client_id: number | null; problem: string; files_gone: number; by: string; by_id: number; at: number };
export type Email = { id: number; state: EmailState; senderId: number | null; sender: string; to: string; cc: string; ownCopy: string; subject: string; html: string; client: number | null; problem: string; filesGone: boolean; by: string; mine: boolean; at: number; files: EmailFile[] };
export type EmailLine = { id: number; state: EmailState; sender: string; to: string; subject: string; start: string; files: number; by: string; at: number };
export type EmailInput = { sender: number | null; to: string; cc: string; subject: string; html: string };

const may = (user: User) => { if (levelOf(user, "email") < 1) throw new Problem("Your role does not allow this."); };
const line = (value: unknown, label: string, max: number) => {
  const clean = String(value ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
  if (clean.length > max) throw new Problem(`“${label}” is too long.`);
  return clean;
};
// A stopped server leaves an email on "sending". Nobody knows then if it went out.
const settle = (state: EmailState, at: number): EmailState => (state === "sending" && at < Date.now() - 180_000 ? "unsure" : state);

// ----- The text -----

const styles: Record<string, string> = { p: "margin:0 0 12px", h2: "margin:20px 0 8px;font-size:20px;line-height:1.35", h3: "margin:16px 0 6px;font-size:17px;line-height:1.4", ul: "margin:0 0 12px;padding-left:24px", ol: "margin:0 0 12px;padding-left:24px", li: "margin:0 0 4px", blockquote: "margin:0 0 12px;padding-left:14px;border-left:3px solid #d9dee1;color:#5b6b74", hr: "border:0;border-top:1px solid #d9dee1;margin:18px 0", a: "color:#0b5cad" };
const picture = /^\/office\/email-file\/(\d+)$/;
/** Keeps what the editor can make. Pictures only when they belong to this email. */
const tidy = (html: unknown, pictures: number[]) => {
  const text = String(html ?? "");
  if (text.length > 400_000) throw new Problem("The text is too long.");
  return sanitizeHtml(text, {
    allowedTags: ["p", "h2", "h3", "strong", "b", "em", "i", "u", "s", "a", "ul", "ol", "li", "blockquote", "hr", "br", "img"],
    allowedAttributes: { a: ["href"], img: ["src", "alt"], ol: ["start"] },
    allowedSchemes: ["http", "https", "mailto", "tel"], allowProtocolRelative: false,
    transformTags: { h1: "h2", h4: "h3" },
    exclusiveFilter: (f) => (f.tag === "img" && !pictures.includes(Number(picture.exec(f.attribs.src ?? "")?.[1]))),
  }).trim();
};
const forMail = (html: string) => sanitizeHtml(html, {
  allowedTags: false, allowedAttributes: false, allowedSchemes: ["http", "https", "mailto", "tel", "cid"],
  transformTags: {
    ...Object.fromEntries(Object.entries(styles).map(([tag, style]) => [tag, (name: string, attribs: Record<string, string>) => ({ tagName: name, attribs: { ...attribs, style } })])),
    img: (name, attribs) => ({ tagName: name, attribs: { alt: attribs.alt ?? "", src: `cid:picture-${picture.exec(attribs.src ?? "")?.[1]}@griffitystudios`, style: "max-width:100%;height:auto;border-radius:6px" } }),
  },
}).replace(/<p style="[^"]*"><\/p>/g, "<p style=\"margin:0 0 12px\"><br></p>");
const entities = (t: string) => t.replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
const plainWords = (html: string) => entities(html.replace(/<li>(\s*<p>)?/g, "- ").replace(/<\/p>\s*<\/li>/g, "</li>").replace(/<a [^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/g, (_, href: string, text: string) => (text === href || href === `mailto:${text}` ? text : `${text} (${href})`)).replace(/<br\s*\/?>/g, "\n").replace(/<hr\s*\/?>/g, "\n---\n").replace(/<\/(p|h2|h3|blockquote|ul|ol)>/g, "\n\n").replace(/<\/li>/g, "\n").replace(/<[^>]+>/g, "")).replace(/\n{3,}/g, "\n\n").trim();

// ----- Everyone's own copy -----

const hash = (user: number, code: string) => createHash("sha256").update(`${user}:${code}`).digest("hex");
/** The address that gets a copy of everything this person sends. Empty until it is confirmed. */
export const ownCopy = (user: User) => one<{ address: string }>("SELECT address FROM email_people WHERE user_id = ?", user.id)?.address ?? "";
export const waitingCopy = (user: User) => { const r = one<{ waiting: string; until: number }>("SELECT waiting, until FROM email_people WHERE user_id = ?", user.id); return r && r.until > Date.now() ? r.waiting : ""; };
/** A code proves that the address is right. One wrong letter would send client emails to a stranger. */
export async function askCopy(user: User, value: string) {
  may(user);
  const address = String(value ?? "").trim().toLowerCase();
  if (!isEmail(address)) throw new Problem("Check the email address.");
  if (/@(.+\.)?griffitystudios\.com$/.test(address)) throw new Problem("Use your own email here, not one of the company. Those all arrive in the same mailbox.");
  const from = automaticSender();
  if (!from) throw new Problem("Email is not ready yet. An admin adds the password of the mailbox under Settings → Email addresses.");
  const code = String(randomInt(100_000, 1_000_000));
  run("INSERT INTO email_people (user_id, waiting, code, until, tries) VALUES (?, ?, ?, ?, 0) ON CONFLICT (user_id) DO UPDATE SET waiting = excluded.waiting, code = excluded.code, until = excluded.until, tries = 0", user.id, address, hash(user.id, code), Date.now() + 20 * 60_000);
  const text = `Hi ${user.name.split(" ")[0]},\n\nYour code for Email in the Griffity office is ${code}. It works for 20 minutes.\n\nIf you did not ask for this, you can ignore it.`;
  const r = await post(from, { to: [address], subject: withTest("Your code for the Griffity office"), text, html: text.replace(code, `<b>${code}</b>`).replace(/[&](?!\w+;)/g, "&amp;").replace(/\n/g, "<br>"), files: [], private: true });
  if (r.state === "failed") throw new Problem(`The code was not sent. ${r.problem}`);
}
export function confirmCopy(user: User, code: string) {
  may(user);
  const row = one<{ waiting: string; code: string; until: number; tries: number }>("SELECT waiting, code, until, tries FROM email_people WHERE user_id = ?", user.id);
  if (!row?.waiting || row.until < Date.now() || row.tries >= 6) throw new Problem("This code does not work any more. Ask for a new one.");
  run("UPDATE email_people SET tries = tries + 1 WHERE user_id = ?", user.id);
  if (!timingSafeEqual(Buffer.from(row.code), Buffer.from(hash(user.id, String(code ?? "").replace(/\s/g, ""))))) throw new Problem("This code is not right.");
  run("UPDATE email_people SET address = waiting, waiting = '', code = '', until = 0, tries = 0 WHERE user_id = ?", user.id);
  log(user.name, `Copies of their emails go to ${row.waiting}`);
}

// ----- Reading -----

const seen = (user: User) => (levelOf(user, "email") >= 2 ? `(e.by_id = ? OR (e.shared = 1 AND e.state <> 'draft'${levelOf(user, "staffpapers") >= 1 ? "" : ` AND NOT EXISTS (SELECT 1 FROM docs p WHERE p.id = e.doc_id AND p.kind = 'letter' AND p.type IN (${privateTypes.map((t) => `'${t}'`).join(", ")}))`}))` : "e.by_id = ?");
const files = (id: number) => all<{ id: number; name: string; size: number; inside: number; file_id: string | null }>("SELECT id, name, size, inside, file_id FROM email_files WHERE email_id = ? ORDER BY id", id);
function row(user: User, id: number) {
  return levelOf(user, "email") >= 1 ? one<Row>(`SELECT * FROM emails e WHERE e.id = ? AND ${seen(user)}`, id, user.id) : undefined;
}
export function getEmail(user: User, id: number): Email | null {
  const e = row(user, id);
  return e ? { id: e.id, state: settle(e.state, e.at), senderId: e.sender_id, sender: e.sender, to: e.recipients, cc: e.cc, ownCopy: e.by_id === user.id ? e.own_copy : "", subject: e.subject, html: e.html, client: e.client_id, problem: e.problem, filesGone: e.files_gone === 1, by: e.by, mine: e.by_id === user.id, at: e.at, files: files(id).map((f) => ({ id: f.id, name: f.name, size: f.size, inside: f.inside === 1, here: f.file_id !== null })) } : null;
}
const PAGE = 50;
const lineSelect = "SELECT e.id, e.state, e.sender, e.recipients AS 'to', e.subject, substr(e.words, 1, 160) AS start, (SELECT COUNT(*) FROM email_files f WHERE f.email_id = e.id AND f.inside = 0) AS files, e.by, e.at FROM emails e";
export function listEmails(user: User, o: { drafts?: boolean; search?: string; page?: number; others?: boolean }): { list: EmailLine[]; more: boolean } {
  if (levelOf(user, "email") < 1) return { list: [], more: false };
  const words = String(o.search ?? "").trim().split(/\s+/).filter(Boolean).slice(0, 6);
  const like = words.map(() => "(e.subject || ' ' || e.recipients || ' ' || e.cc || ' ' || e.words || ' ' || e.by) LIKE ? ESCAPE '\\'").join(" AND ");
  const list = all<EmailLine>(`${lineSelect} WHERE ${o.others ? seen(user) : "e.by_id = ?"} AND e.state ${o.drafts ? "=" : "<>"} 'draft'${like && ` AND ${like}`} ORDER BY e.at DESC, e.id DESC LIMIT ${PAGE + 1} OFFSET ?`, user.id, ...words.map((w) => `%${w.replace(/[\\%_]/g, "\\$&")}%`), Math.max(0, (o.page ?? 1) - 1) * PAGE);
  return { list: list.slice(0, PAGE).map((e) => ({ ...e, state: settle(e.state, e.at) })), more: list.length > PAGE };
}
export const emailsOfClient = (user: User, client: number) => (levelOf(user, "email") < 1 ? [] : all<EmailLine>(`${lineSelect} WHERE e.client_id = ? AND e.state <> 'draft' AND ${seen(user)} ORDER BY e.at DESC LIMIT 20`, client, user.id).map((e) => ({ ...e, state: settle(e.state, e.at) })));

/** What the writing screen needs */
export function writing(user: User) {
  const shown = sendersFor(user);
  return {
    senders: shown.map((s) => ({ id: s.id, address: s.address, signature: signatureHtml(signOf(s), (p) => `/images/signature/${p}.png`) })),
    last: one<{ sender_id: number }>("SELECT sender_id FROM emails WHERE by_id = ? AND state = 'sent' ORDER BY at DESC LIMIT 1", user.id)?.sender_id ?? null,
    clients: levelOf(user, "work") ? listClients(user).filter((c) => c.email).map((c) => ({ id: c.id, name: c.name, email: c.email })) : [],
    templates: all<{ id: number; name: string; subject: string; html: string; by_id: number }>("SELECT id, name, subject, html, by_id FROM email_templates ORDER BY name COLLATE NOCASE").map(({ by_id, ...t }) => ({ ...t, mine: by_id === user.id || levelOf(user, "email") >= 2 })),
    test: process.env.NEXT_PUBLIC_SITE_ENV === "test", maxMb: MAX_MB,
  };
}
export type Writing = ReturnType<typeof writing>;

// ----- Writing -----

const draft = (user: User, id: number) => {
  const e = one<Row>("SELECT * FROM emails WHERE id = ? AND by_id = ?", id, user.id);
  if (!e) throw new Problem("This email was not found.");
  if (settle(e.state, e.at) === "sent" || settle(e.state, e.at) === "sending") throw new Problem("This email was already sent.");
  return e;
};
/** Saves while someone writes. Nothing is checked here except the size, so half an address is fine. */
export function saveDraft(user: User, id: number | null, input: EmailInput): number {
  may(user);
  if (id !== null) draft(user, id);
  const html = tidy(input.html, id === null ? [] : files(id).filter((f) => f.inside && f.file_id).map((f) => f.id));
  const values = [Number(input.sender) || null, line(input.to, "To", 1000), line(input.cc, "CC", 1000), line(input.subject, "Subject", 200), html, plainWords(html), Date.now()] as const;
  if (id === null) return Number(run("INSERT INTO emails (sender_id, recipients, cc, subject, html, words, at, by, by_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", ...values, user.name, user.id).lastInsertRowid);
  run("UPDATE emails SET sender_id = ?, recipients = ?, cc = ?, subject = ?, html = ?, words = ?, at = ? WHERE id = ? AND state IN ('draft', 'failed', 'unsure', 'sending')", ...values, id);
  return id;
}
function dropFiles(list: { id: number; file_id: string | null }[]) {
  for (const f of list) if (f.file_id) { rmSync(path.join(privateDir, f.file_id), { force: true }); run("DELETE FROM files WHERE id = ?", f.file_id); }
}
export function deleteDraft(user: User, id: number) {
  may(user);
  const e = draft(user, id);
  if (e.state !== "draft") throw new Problem("Only a draft can be deleted. What was sent stays in the history.");
  const list = files(id);
  run("DELETE FROM emails WHERE id = ?", id);
  dropFiles(list);
}
const room = (id: number, size: number) => {
  const used = files(id).reduce((t, f) => t + (f.file_id ? f.size : 0), 0);
  if (used + size > MAX_MB * MB) throw new Problem(`All files together can be ${MAX_MB} MB at most, because many mailboxes refuse more. Send a link for bigger files.`);
};
export function mayAttach(user: User, id: number, size: number) { may(user); draft(user, id); room(id, size); }
export function attach(user: User, id: number, file: { id: string; name: string; size: number }, inside: boolean): EmailFile {
  try {
    draft(user, id); room(id, file.size);
    if (inside && !/\.(png|jpe?g|gif|webp)$/i.test(file.name)) throw new Problem("Choose a PNG, JPG, GIF or WebP picture.");
    if (files(id).length >= 30) throw new Problem("An email can have 30 files at most.");
  } catch (error) { dropFiles([{ id: 0, file_id: file.id }]); throw error; }
  const made = Number(run("INSERT INTO email_files (email_id, file_id, name, size, inside) VALUES (?, ?, ?, ?, ?)", id, file.id, file.name, file.size, inside ? 1 : 0).lastInsertRowid);
  return { id: made, name: file.name, size: file.size, inside, here: true };
}
/** Its own copy, so the email keeps the version that was sent when the file changes in Downloads */
async function duplicate(user: User, from: { id: string; name: string; size: number }) {
  const id = randomBytes(18).toString("base64url");
  await copyFile(path.join(privateDir, from.id), path.join(privateDir, id));
  run("INSERT INTO files (id, name, size, by, by_id, at) VALUES (?, ?, ?, ?, ?, ?)", id, from.name, from.size, user.name, user.id, Date.now());
  return { id, name: from.name, size: from.size };
}
export async function attachDownload(user: User, id: number, download: number) {
  may(user); draft(user, id);
  const file = levelOf(user, "downloads") >= 1 ? fileFor(user, download, null) : null;
  const size = file && one<{ size: number }>("SELECT size FROM files WHERE id = ?", file.id)?.size;
  if (!file || !size) throw new Problem("This file was not found in Downloads.");
  room(id, size);
  return attach(user, id, await duplicate(user, { ...file, size }), false);
}
export function detach(user: User, file: number) {
  may(user);
  const f = one<{ id: number; email_id: number; file_id: string | null }>("SELECT id, email_id, file_id FROM email_files WHERE id = ?", file);
  if (!f) return;
  draft(user, f.email_id);
  run("DELETE FROM email_files WHERE id = ?", file);
  dropFiles([f]);
}
/** For the picture in the text and the attachments in the history */
export function emailFile(user: User, id: number) {
  const f = one<{ email_id: number; file_id: string | null; name: string; inside: number }>("SELECT email_id, file_id, name, inside FROM email_files WHERE id = ?", id);
  return f?.file_id && row(user, f.email_id) ? { id: f.file_id, name: f.name, inside: f.inside === 1 } : null;
}

export async function sendEmail(user: User, id: number): Promise<{ state: "sent" | "failed" | "unsure"; problem: string }> {
  may(user);
  const e = draft(user, id);
  const copy = ownCopy(user);
  if (!copy) throw new Problem("Confirm your own email address first.");
  const from = senderFor(user, e.sender_id ?? 0);
  if (!from) throw new Problem("Choose the address it is sent from.");
  const to = recipients(e.recipients, 10), cc = recipients(e.cc, 10, false).filter((c) => !to.includes(c));
  if (!e.subject) throw new Problem("Write a subject.");
  if (!plainWords(e.html) && !/<img/.test(e.html)) throw new Problem("Write a text.");
  const list = files(id).filter((f) => !f.inside || e.html.includes(`/office/email-file/${f.id}"`));
  if (list.some((f) => !f.file_id || !existsSync(path.join(privateDir, f.file_id)))) throw new Problem("One of the files is not here any more. Remove it and add it again.");
  const spoken = [...to, ...cc].map((a) => a.toLowerCase());
  const client = levelOf(user, "work") ? listClients(user).find((c) => c.email && c.email.toLowerCase().split(/[,;\s]+/).some((m) => spoken.includes(m)))?.id ?? null : null;
  // Only one press can change it to "sending", so it never goes out twice
  if (!run("UPDATE emails SET state = 'sending', problem = '', sender = ?, shared = ?, recipients = ?, cc = ?, own_copy = ?, client_id = ?, at = ? WHERE id = ? AND state = ? AND at = ?", from.address, from.kind === "shared" ? 1 : 0, to.join(", "), cc.join(", "), copy, client, Date.now(), id, e.state, e.at).changes) throw new Problem("It is being sent right now, or it was changed in another window. Look in Sent first.");
  let result: { state: "sent" | "failed" | "unsure"; problem: string } = { state: "failed", problem: "The email could not be made." };
  try {
    result = await post(from, { to, cc, ownCopy: copy, subject: withTest(e.subject), html: forMail(e.html), text: plainWords(e.html), files: list.map((f) => ({ filename: f.name, path: path.join(privateDir, f.file_id!), ...(f.inside ? { cid: `picture-${f.id}@griffitystudios`, contentDisposition: "inline" as const } : {}) })) });
  } catch (error) {
    if (error instanceof Problem) result.problem = error.message; else console.error("Office email:", error);
  }
  run("UPDATE emails SET state = ?, problem = ?, at = ? WHERE id = ?", result.state, result.problem, Date.now(), id);
  if (result.state === "sent") log(user.name, from.kind === "shared" ? `Emailed “${e.subject}” to ${to.join(", ")} from ${from.address}` : `Sent an email from ${from.address}`);
  return result;
}
/** A new draft with the same text, people and files */
export async function useAgain(user: User, id: number): Promise<number> {
  const e = getEmail(user, id);
  if (!e) throw new Problem("This email was not found.");
  const made = saveDraft(user, null, { sender: senderFor(user, e.senderId ?? 0)?.id ?? null, to: e.to, cc: e.cc, subject: e.subject, html: "" });
  let html = e.html;
  for (const f of files(id)) {
    if (!f.file_id || !existsSync(path.join(privateDir, f.file_id))) continue;
    const copy = attach(user, made, await duplicate(user, { id: f.file_id, name: f.name, size: f.size }), f.inside === 1);
    html = html.replaceAll(`/office/email-file/${f.id}"`, `/office/email-file/${copy.id}"`);
  }
  saveDraft(user, made, { sender: senderFor(user, e.senderId ?? 0)?.id ?? null, to: e.to, cc: e.cc, subject: e.subject, html });
  return made;
}

// ----- Templates -----

export function saveTemplate(user: User, input: { name: string; subject: string; html: string }) {
  may(user);
  const name = line(input.name, "Name", 80);
  if (!name) throw new Problem("Give the template a name.");
  const html = tidy(input.html, []);
  if (!plainWords(html)) throw new Problem("Write a text first.");
  const old = one<{ id: number; by_id: number }>("SELECT id, by_id FROM email_templates WHERE name = ?", name);
  if (old && old.by_id !== user.id && levelOf(user, "email") < 2) throw new Problem("Someone else has a template with this name. Choose another name.");
  if (old) run("UPDATE email_templates SET subject = ?, html = ?, at = ? WHERE id = ?", line(input.subject, "Subject", 200), html, Date.now(), old.id);
  else run("INSERT INTO email_templates (name, subject, html, by, by_id, at) VALUES (?, ?, ?, ?, ?, ?)", name, line(input.subject, "Subject", 200), html, user.name, user.id, Date.now());
}
export function removeTemplate(user: User, id: number) {
  may(user);
  if (!run(`DELETE FROM email_templates WHERE id = ?${levelOf(user, "email") >= 2 ? "" : " AND by_id = ?"}`, id, ...(levelOf(user, "email") >= 2 ? [] : [user.id])).changes) throw new Problem("Only the person who made it can delete it.");
}

// ----- Attachments go after 90 days. The text and the names of the files stay. -----

export function dropOldFiles(now = Date.now()) {
  for (const { id } of all<{ id: number }>("SELECT id FROM emails WHERE state <> 'draft' AND files_gone = 0 AND at < ?", now - DAYS * 86_400_000)) {
    const list = files(id).filter((f) => f.file_id);
    together(() => { run("UPDATE email_files SET file_id = NULL WHERE email_id = ?", id); run("UPDATE emails SET files_gone = ? WHERE id = ?", list.length ? 1 : 2, id); });
    dropFiles(list);
  }
}
/** Only for admins: where the company's copies are */
export const companyCopy = (user: User) => (user.admin ? getSetting("mail").bcc : "");
