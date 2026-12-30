import type { Bank } from "./banks";
import { cash, monthName } from "@/components/office/time";

// The words of the emails. They are filled in for you and can be changed before sending.

export const bankLines = (b: Omit<Bank, "id" | "active">): [string, string][] => ([["Account name", b.holder], ["Account number", b.account], ["Bank", b.bank], ["Branch", b.branch], ["Location", b.place], ["SWIFT (8 characters)", b.swift], ["SWIFT (11 characters)", b.swiftLong]] as [string, string][]).filter(([, v]) => v);
export const bankText = (b: Bank) => bankLines(b).map(([k, v]) => `${k}: ${v}`).join("\n");
export const NO_BANK = "[Choose a bank account]";
const hello = (contact: string, client: string) => `Hi ${contact.replace(/^(mr|mrs|ms|miss|dr|er)\.?\s+/i, "").split(" ")[0] || client},`;
const join = (list: string[]) => (list.length < 2 ? (list[0] ?? "") : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`);
const lower = (t: string) => (/^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);

export type ForWords = { number: string; date: string; client: string; contact: string; lines: string[]; balance: number; currency: string; /** Older invoices that are asked for again */ dues: { number: string; balance: number }[] };
/** On papers for clients abroad “NPR” is clearer than “Rs” */
const plain = (value: number, currency: string) => cash(value, currency).replace(/^Rs /, "NPR ");
/** The amounts in the message. A block of its own, so it can change while the rest stays. */
export const amountText = (i: ForWords) => (i.dues.length ? `This invoice: ${plain(i.balance, i.currency)}\n${i.dues.map((d) => `Past due, ${d.number}: ${plain(d.balance, i.currency)}`).join("\n")}\nTotal to pay: ${plain(i.balance + i.dues.reduce((t, d) => t + d.balance, 0), i.currency)}` : `Amount due: ${plain(i.balance, i.currency)}`);
export const invoiceSubject = (i: ForWords) => `Invoice ${i.number} for ${monthName(i.date.slice(0, 7))} | Griffity Studios`;
export const invoiceText = (i: ForWords, bank: Bank | null, way: "email" | "whatsapp") => `${hello(i.contact, i.client)}

I hope you're doing well. ${way === "email" ? "Please find attached the invoice" : "Here is the invoice"} (${i.number}) for ${monthName(i.date.slice(0, 7))}, covering ${join(i.lines.slice(0, 6).map(lower))}${i.lines.length > 6 ? " and more" : ""}.

You can make the payment using the bank details below:

${bank ? bankText(bank) : NO_BANK}

${amountText(i)}

Once the transfer is done, feel free to share the payment slip and I'll confirm on my end. Do let me know if you have any questions.

Thank you, and looking forward to the month ahead.

Best regards,
Griffity Studios`;

export type ForReceipt = { receipt: string; number: string; client: string; contact: string; day: string; received: number; parts: [string, number][]; left: number; /** For more than one invoice: what each one got */ covers: { number: string; now: number; left: number }[]; currency: string; email: string };
const forWhich = (r: ForReceipt) => (r.covers.length > 1 ? `invoices ${join(r.covers.map((c) => c.number))}` : `invoice ${r.number}`);
export const receiptSubject = (r: ForReceipt) => `Receipt ${r.receipt} for ${forWhich(r)} | Griffity Studios`;
export const receiptText = (r: ForReceipt) => `${hello(r.contact, r.client)}

Thank you. We received ${plain(r.received, r.currency)} on ${r.day} for ${forWhich(r)}. Your receipt is attached.
${r.covers.length > 1 ? `\n${r.covers.map((c) => `${c.number}: ${plain(c.now, r.currency)}${c.left > 0 ? `, ${plain(c.left, r.currency)} left` : ", paid in full"}`).join("\n")}\n` : ""}${r.parts.length ? `\nWe also counted:\n${r.parts.map(([k, v]) => `${k}: ${plain(v, r.currency)}`).join("\n")}\n` : ""}
${r.left > 0 ? `Still to pay: ${plain(r.left, r.currency)}` : r.covers.length > 1 ? "All of them are now paid in full." : "This invoice is now paid in full."}

This email was sent automatically. For questions, write to ${r.email}.

Best regards,
Griffity Studios`;
