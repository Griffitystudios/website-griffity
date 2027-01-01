import "server-only";
import { randomBytes } from "node:crypto";
import { levelOf, type User } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { log } from "@/lib/cms/db";
import { address } from "./address";
import { activeBanks, chooseBank } from "./banks";
import { all, one, run } from "./db";
import { invoiceSender, recipients, sendPaper, type State } from "./mailer";
import { duesOf, getInvoice, getReceipt, partsOf, setDues } from "./money";
import { invoiceFor, receiptFor } from "./papers";
import { fileName, makePdf } from "./pdf";
import { invoiceCard, receiptCard } from "./mail-card";
import { receiptSubject, receiptText } from "./send-words";
import { getSetting } from "./settings";
import { hasSignature, signPaper } from "./sign";

// Invoices and receipts on their way to the client.

export type SendInput = { key: string; bank: number; to: string; subject: string; body: string; dues: number[]; sign?: boolean };
export type ChatInput = { key: string; bank: number; phone: string; body: string; dues: number[]; sign?: boolean };
export type Sent = { id: number; payment: number | null; way: "email" | "whatsapp"; sender: string; to: string; state: State; problem: string; by: string; at: number };

const oneLine = (value: unknown) => String(value ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
const many = (value: unknown) => String(value ?? "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").trim();

function openInvoice(user: User, id: number) {
  if (levelOf(user, "money") < 1) throw new Problem("Your role does not allow this.");
  const found = getInvoice(user, id);
  if (!found) throw new Problem("This invoice was not found.");
  if (found.invoice.cancelled !== null) throw new Problem("This invoice is cancelled.");
  if (found.invoice.paid >= found.invoice.total) throw new Problem("This invoice is already paid.");
  return found;
}
/** The client must read the same account in the message as on the invoice */
function checkBody(value: unknown, bank: number) {
  const body = many(value);
  if (body.length < 10) throw new Problem("Write a message.");
  if (body.length > 6000) throw new Problem("The message is too long.");
  const list = activeBanks();
  const chosen = list.find((b) => b.id === bank);
  if (!chosen) throw new Problem("Choose a bank account.");
  if (!body.includes(chosen.account) || list.some((b) => b.id !== bank && !chosen.account.includes(b.account) && body.includes(b.account))) throw new Problem("The message does not show the bank account you chose. Press “Write it again” or correct the account number.");
  return body;
}

export async function sendInvoice(user: User, id: number, input: SendInput) {
  const found = openInvoice(user, id);
  const to = recipients(input.to);
  const subject = oneLine(input.subject);
  if (!subject || subject.length > 200) throw new Problem(subject ? "The subject is too long." : "Write a subject.");
  const body = checkBody(input.body, Number(input.bank));
  setDues(user, id, input.dues);
  chooseBank(id, Number(input.bank));
  if (input.sign === true) signPaper(user, id);
  const made = invoiceFor(user, id)!;
  const { invoice: i } = found, dues = duesOf(id);
  const html = invoiceCard(body, { number: i.number, date: i.date, client: i.client, contact: "", lines: [], balance: i.total - i.paid, currency: i.currency, dues }, activeBanks().find((b) => b.id === Number(input.bank))!);
  const result = await sendPaper(user, { key: String(input.key), invoice: id, to, subject, body, card: { html, picture: "amber-invoice" }, file: { filename: fileName(made.name), content: await makePdf(made.document) } });
  if (result.state === "sent") log(user.name, `Emailed the invoice ${found.invoice.number} to ${to.join(", ")}`);
  return result;
}

/** WhatsApp cannot take a file from a website, so the message has a private link to the PDF. The person presses send there. */
export function openChat(user: User, id: number, input: ChatInput): string {
  const found = openInvoice(user, id);
  const phone = whatsappNumber(String(input.phone ?? ""));
  if (!phone) throw new Problem("Check the WhatsApp number. Start with the country code, like +977.");
  const body = checkBody(input.body, Number(input.bank));
  if (!/^[\w-]{10,60}$/.test(String(input.key))) throw new Problem("Reload the page and try again.");
  setDues(user, id, input.dues);
  chooseBank(id, Number(input.bank));
  if (input.sign === true) signPaper(user, id);
  const link = `${address()}/share/paper/${linkFor(id)}`;
  if (!one("SELECT 1 FROM mails WHERE key = ?", input.key)) {
    run("INSERT INTO mails (key, invoice_ref, way, recipient, body, state, by, by_id, at) VALUES (?, ?, 'whatsapp', ?, ?, 'opened', ?, ?, ?)", input.key, id, `+${phone}`, body, user.name, user.id, Date.now());
    log(user.name, `Opened WhatsApp with the invoice ${found.invoice.number} for +${phone}`);
  }
  return `https://wa.me/${phone}?text=${encodeURIComponent(`${body}\n\nInvoice (PDF): ${link}`)}`;
}
/** Nepali mobile numbers are often written without the country code */
export function whatsappNumber(value: string) {
  const first = value.split(/[,/;]/)[0].trim();
  let digits = first.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (!first.startsWith("+") && /^0?9[678]\d{8}$/.test(digits)) digits = `977${digits.replace(/^0/, "")}`;
  return /^[1-9]\d{8,14}$/.test(digits) ? digits : "";
}

const DAYS = 90;
function linkFor(invoice: number) {
  run("DELETE FROM paper_links WHERE until < ?", Date.now());
  const until = Date.now() + DAYS * 86_400_000;
  const known = one<{ token: string }>("SELECT token FROM paper_links WHERE invoice_ref = ?", invoice)?.token;
  if (known) { run("UPDATE paper_links SET until = ? WHERE token = ?", until, known); return known; }
  const token = randomBytes(24).toString("base64url");
  run("INSERT INTO paper_links (token, invoice_ref, until) VALUES (?, ?, ?)", token, invoice, until);
  return token;
}
/** The client and invoice behind a link, while it works */
export const linkedInvoice = (token: string) => (/^[\w-]{32}$/.test(token) ? one<{ id: number; clientId: number; clientName: string }>("SELECT i.reference_id AS id, i.client_id AS clientId, c.name AS clientName FROM paper_links l JOIN invoices i ON i.reference_id = l.invoice_ref JOIN clients c ON c.id = i.client_id WHERE l.token = ? AND l.until > ?", token, Date.now()) : undefined);

const dayWords = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
export async function sendReceipt(user: User, payment: number, key: string, to: string) {
  if (levelOf(user, "money") < 2) throw new Problem("Only people who record payments can do this.");
  const f = getReceipt(user, payment);
  if (!f) throw new Problem("Make the receipt first.");
  const list = recipients(to);
  const parts = partsOf(f.payment);
  const words = { receipt: f.payment.receipt!, number: f.invoice.number, client: f.invoice.client, contact: f.client.contact, day: dayWords(f.payment.paidOn), received: f.payment.amount - parts.reduce((t, [, v]) => t + v, 0), parts, left: f.left, covers: f.covers, currency: f.invoice.currency, email: getSetting("mail").invoices };
  const made = receiptFor(user, payment)!;
  const result = await sendPaper(user, { key: String(key), invoice: f.invoice.id, payment, to: list, subject: receiptSubject(words), body: receiptText(words), card: { html: receiptCard(receiptText(words)), picture: "amber-letter" }, file: { filename: fileName(made.name), content: await makePdf(made.document) } });
  if (result.state === "sent") log(user.name, `Emailed the receipt ${words.receipt} to ${list.join(", ")}`);
  return result;
}

/** Everything that was sent for an invoice, newest first. A receipt for more invoices shows on each of them. */
export const listSent = (invoice: number) => all<Sent>("SELECT m.id, COALESCE(o.id, m.payment_id) AS payment, m.way, m.sender, m.recipient AS 'to', m.state, m.problem, m.by, m.at FROM mails m LEFT JOIN payments p ON p.id = m.payment_id LEFT JOIN payments o ON o.receipt_id = p.receipt_id AND o.invoice_ref = ? WHERE m.invoice_ref = ? OR o.id IS NOT NULL ORDER BY m.id DESC", invoice, invoice).map((m) => (m.state === "sending" && m.at < Date.now() - 120_000 ? { ...m, state: "unsure" as const } : m));
/** What the windows on the invoice page need */
export const sendOptions = (user: User) => ({
  from: invoiceSender()?.address ?? "",
  banks: activeBanks(), bcc: user.admin ? getSetting("mail").bcc : "", signature: hasSignature(user), test: process.env.NEXT_PUBLIC_SITE_ENV === "test",
});
export type SendOptions = ReturnType<typeof sendOptions>;
