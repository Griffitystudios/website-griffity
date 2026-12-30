import "server-only";
import { levelOf, type User } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { log } from "@/lib/cms/db";
import { invoiceBank } from "./banks";
import { all, one, run, together } from "./db";
import { countPayment } from "./parts";
import { isCurrency } from "./currencies";
import { cash } from "@/components/office/time";
import { paisa } from "./payroll";
import { makeReference, today } from "./references";
import { getSetting, vatOn } from "./settings";

// Money is kept in paisa (whole numbers). VAT is 13% in Nepal.
export const VAT_RATE = 0.13;
export type Line = { description: string; /** Small text under it */ detail?: string; qty: number; rate: number; amount: number };
export type Invoice = { id: number; number: string; date: string; due: string; client: string; clientId: number; department: string; departmentId: number; subtotal: number; discount: number; vat: number; total: number; vatOn: boolean; /** Three letters */ currency: string; /** Rupees for one */ fx: number; /** Discount in percent, or empty */ off: string; paid: number; /** Sent to the client at least once */ sent: number; cancelled: string | null; by: string; byId: number };
type InvoiceRow = Omit<Invoice, "vatOn"> & { vatOn: number };
export type Vendor = { id: number; name: string; contact: string; email: string; phone: string; address: string; pan: string; notes: string; bills: number };
export type Bill = { id: number; vendor: string; vendorId: number; department: string; departmentId: number; date: string; due: string; billNo: string; description: string; amount: number; vat: number; paid: number; by: string; byId: number };
export type Payment = { receiptId: number | null; id: number; /** Its number in the register, empty for payments from before receipts */ receipt: string | null; /** Everything that counts: what arrived, TDS, bank fee and the rest */ amount: number; tds: number; fee: number; other: number; otherName: string; /** What the bank gave in rupees, for other currencies */ npr: number | null; paidOn: string; method: string; note: string; by: string };

const text = (value: unknown, label: string, max: number) => {
  const clean = String(value ?? "").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim();
  if (clean.length > max) throw new Problem(`“${label}” is too long.`);
  return clean;
};
const day = (value: unknown, label: string, required = false) => {
  const v = String(value ?? "").trim();
  if (!v) { if (required) throw new Problem(`Choose a date for “${label}”.`); return ""; }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) throw new Problem(`Choose a date for “${label}”.`);
  return v;
};
const number = (value: unknown, label: string, min: number, max: number) => {
  const n = Number(String(value ?? "").replace(/,/g, "").trim());
  if (!Number.isFinite(n) || n < min || n > max) throw new Problem(`Check “${label}”.`);
  return n;
};
const seeAll = (user: User) => levelOf(user, "money") >= 2;
const mine = (user: User, department: number) => seeAll(user) || user.department === department;

// ----- Invoices to clients -----

export type LineInput = { description: string; detail?: string; qty: string | number; rate: string | number };
export type Discount = { discount?: string | number; discountAs?: "percent" | "amount" };
export type InCurrency = { currency?: string; rate?: string };
export type InvoiceInput = { client: number; date: string; due?: string; lines: LineInput[]; quote?: number | null; /** Older open invoices to ask for again */ dues?: number[]; /** How the date is written on it */ style?: string } & Discount & InCurrency;

/** Lines, discount and VAT, the same way for invoices and quotations */
export function addUp(input: { lines: LineInput[] } & Discount & InCurrency, date: string) {
  const rows = Array.isArray(input.lines) ? input.lines : [];
  if (rows.length < 1 || rows.length > 20) throw new Problem("Add between one and twenty lines.");
  const lines: Line[] = rows.map((r) => {
    const description = text(r.description, "Description", 200);
    if (description.length < 2) throw new Problem("Write what each line is for.");
    const qty = number(r.qty, "Quantity", 0.01, 100000);
    const rate = paisa(r.rate, "Rate");
    return { description, detail: text(r.detail, "Details", 200), qty, rate, amount: Math.round(qty * rate) };
  });
  const subtotal = lines.reduce((sum, l) => sum + l.amount, 0);
  const percent = input.discountAs === "percent" ? String(input.discount ?? "").replace(/[%\s]/g, "") : "";
  if (percent && !(/^\d{1,2}(\.\d{1,2})?$/.test(percent))) throw new Problem("Check the discount. Write a percent below 100, like 10.");
  const off = Number(percent) ? String(Number(percent)) : "";
  const discount = input.discountAs === "percent" ? Math.round((subtotal * Number(off)) / 100) : input.discount ? paisa(input.discount, "Discount") : 0;
  const currency = input.currency || "NPR";
  if (!isCurrency(currency)) throw new Problem("Choose a currency.");
  const fx = currency === "NPR" ? 1 : Number(String(input.rate ?? "").replace(/[,\s]/g, ""));
  if (!(fx > 0 && fx < 100_000)) throw new Problem(`Write how many rupees 1 ${currency} is.`);
  if (subtotal - discount <= 0) throw new Problem("The total must be more than zero.");
  const on = vatOn(date);
  const vat = on ? Math.round((subtotal - discount) * VAT_RATE) : 0;
  return { currency, fx, off, lines, subtotal, discount, on, vat, total: subtotal - discount + vat };
}
/** The client, when this person may make papers for them */
export function clientFor(user: User, id: number) {
  if (levelOf(user, "money") < 1) throw new Problem("Your role does not allow this.");
  const client = one<{ id: number; name: string; departmentId: number }>("SELECT id, name, department_id AS departmentId FROM clients WHERE id = ?", Number(id));
  if (!client || !mine(user, client.departmentId)) throw new Problem(client ? "Choose a client of your own department." : "Choose a client.");
  return client;
}
export { day as dayField, text as textField, mine as ownDepartment };

export function makeInvoice(user: User, input: InvoiceInput): { id: number; number: string } {
  const client = clientFor(user, input.client);
  const date = day(input.date, "Invoice date", true);
  const due = day(input.due, "Due date");
  if (due && due < date) throw new Problem("The due date is before the invoice date.");
  const { currency, fx, off, lines, subtotal, discount, on, vat, total } = addUp(input, date);
  // Before a number is taken, so a wrong one never leaves an empty number behind
  const wanted = Array.isArray(input.dues) ? input.dues.map(Number) : [];
  if (wanted.length && wanted.some((w) => !openInvoices(user, client.id).some((o) => o.id === w && o.currency === currency))) throw new Problem("One of the past due invoices is not open any more. Reload the page.");
  const quote = input.quote ? (one<{ id: number }>("SELECT reference_id AS id FROM quotes WHERE reference_id = ? AND client_id = ?", Number(input.quote), client.id)?.id ?? null) : null;
  const made = makeReference(user, { department: client.departmentId, type: "INV", date, title: `${on ? "Tax invoice" : "Invoice"} for ${client.name}`.slice(0, 200), recipient: client.name, note: "", style: input.style }, true);
  run("INSERT INTO invoices (reference_id, client_id, due, lines, subtotal, discount, vat, total, vat_on, currency, fx, off, quote_id, by, by_id, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", made.id, client.id, due, JSON.stringify(lines), subtotal, discount, vat, total, on ? 1 : 0, currency, fx, off, quote, user.name, user.id, Date.now());
  setDues(user, made.id, wanted);
  if (quote) run("UPDATE quotes SET answer = 'accepted' WHERE reference_id = ?", quote);
  return { id: made.id, number: made.number };
}

const invoiceSelect = "SELECT r.id, r.number, r.date, i.due, c.name AS client, c.id AS clientId, d.name AS department, r.department_id AS departmentId, i.subtotal, i.discount, i.vat, i.total, i.vat_on AS vatOn, i.currency, i.fx, i.off, (SELECT COALESCE(SUM(p.amount), 0) FROM payments p WHERE p.invoice_ref = r.id) AS paid, EXISTS (SELECT 1 FROM mails m WHERE m.invoice_ref = r.id AND m.payment_id IS NULL AND m.state IN ('sent', 'opened')) AS sent, r.cancelled, r.by, r.by_id AS byId FROM invoices i JOIN reference_numbers r ON r.id = i.reference_id JOIN clients c ON c.id = i.client_id JOIN departments d ON d.id = r.department_id";

export function listInvoices(user: User): Invoice[] {
  if (levelOf(user, "money") < 1) return [];
  const rows = seeAll(user) ? all<InvoiceRow>(`${invoiceSelect} ORDER BY r.id DESC LIMIT 500`) : all<InvoiceRow>(`${invoiceSelect} WHERE r.department_id = ? ORDER BY r.id DESC LIMIT 500`, user.department ?? -1);
  return rows.map((r) => ({ ...r, vatOn: r.vatOn === 1 }));
}

// ----- Past due: what is still open on older invoices -----

export type Due = { id: number; number: string; date: string; /** Pay before */ due: string; balance: number; net: number; clientId: number; currency: string; fx: number };
const dueSelect = "SELECT r.id, r.number, r.date, i.due, i.client_id AS clientId, i.currency, i.fx, i.total - (SELECT COALESCE(SUM(p.amount), 0) FROM payments p WHERE p.invoice_ref = r.id) AS balance, CAST(i.subtotal - i.discount AS REAL) / i.total AS net FROM invoices i JOIN reference_numbers r ON r.id = i.reference_id";
/** Every invoice with something still to pay, oldest first */
export function openInvoices(user: User, client?: number): Due[] {
  if (levelOf(user, "money") < 1) return [];
  return all<Due>(`${dueSelect} WHERE r.cancelled IS NULL AND balance > 0 AND (? = 1 OR r.department_id = ?) AND (? IS NULL OR i.client_id = ?) ORDER BY r.date, r.id`, seeAll(user) ? 1 : 0, user.department ?? -1, client ?? null, client ?? null);
}
/** The older invoices on this one that are still open. One that was paid or cancelled drops off by itself. */
export const duesOf = (id: number) => all<Due>(`${dueSelect} JOIN invoice_dues d ON d.old_ref = r.id WHERE d.invoice_ref = ? AND r.cancelled IS NULL AND balance > 0 ORDER BY r.date, r.id`, id);
export function setDues(user: User, id: number, list: number[]) {
  const invoice = getInvoice(user, id)?.invoice;
  if (!invoice) throw new Problem("This invoice was not found.");
  const wanted = [...new Set((Array.isArray(list) ? list : []).map(Number))].slice(0, 20);
  const possible = openInvoices(user, invoice.clientId).filter((o) => o.id < id && o.currency === invoice.currency);
  if (wanted.some((w) => !possible.some((o) => o.id === w))) throw new Problem("One of the past due invoices is not open any more. Reload the page.");
  run("DELETE FROM invoice_dues WHERE invoice_ref = ?", id);
  for (const w of wanted) run("INSERT INTO invoice_dues (invoice_ref, old_ref) VALUES (?, ?)", id, w);
}

export function getInvoice(user: User, id: number) {
  const row = one<InvoiceRow>(`${invoiceSelect} WHERE r.id = ?`, id);
  if (!row || !mine(user, row.departmentId)) return null;
  const more = one<{ lines: string; bank: string }>("SELECT lines, bank FROM invoices WHERE reference_id = ?", id)!;
  const lines = JSON.parse(more.lines) as Line[];
  const payments = all<Payment>("SELECT p.id, p.amount, p.tds, p.fee, p.other, p.other_name AS otherName, p.npr, p.paid_on AS paidOn, p.method, p.note, p.by, p.receipt_id AS receiptId, r.number AS receipt FROM payments p LEFT JOIN reference_numbers r ON r.id = p.receipt_id WHERE p.direction = 'in' AND p.invoice_ref = ? ORDER BY p.paid_on, p.id", id);
  const client = one<{ address: string; pan: string; contact: string; email: string; phone: string; tds: string }>("SELECT address, pan, contact, email, phone, tds FROM clients WHERE id = ?", row.clientId)!;
  return { invoice: { ...row, vatOn: row.vatOn === 1 }, lines, payments, dues: duesOf(id), client, bank: invoiceBank(more.bank), paper: getSetting("paper"), vat: getSetting("vat") };
}

export function cancelInvoice(user: User, id: number, reason: string) {
  const found = getInvoice(user, id);
  if (!found) throw new Problem("This invoice was not found.");
  if (levelOf(user, "money") < 3 && found.invoice.byId !== user.id) throw new Problem("Only the person who made it can cancel it.");
  if (found.invoice.cancelled !== null) throw new Problem("This invoice is already cancelled.");
  if (found.payments.length) throw new Problem("This invoice has payments. It cannot be cancelled.");
  const why = text(reason, "Reason", 200);
  if (!why) throw new Problem("Write why it is cancelled.");
  run("UPDATE reference_numbers SET cancelled = ? WHERE id = ?", why, id);
  log(user.name, `Cancelled the invoice ${found.invoice.number}: ${why}`);
}

// ----- Payments (received for invoices, paid for bills) -----

export type PaymentInput = { amount: string | number; paidOn: string; method?: string; note?: string };
/** An empty amount closes the invoice. `tdsAs` says if `tds` is a percent or rupees. */
export type ReceiveInput = PaymentInput & { tds?: string; tdsAs?: "percent" | "rupees"; fee?: string; other?: string; otherName?: string; /** What the bank gave in rupees */ npr?: string; /** Older invoices that this money is also for. They are paid first. */ dues?: number[]; style?: string; key: string };
/** The parts of a payment that never reached the bank, with their names */
export const partsOf = (p: Pick<Payment, "tds" | "fee" | "other" | "otherName">): [string, number][] => ([["TDS", p.tds], ["Bank fee", p.fee], [p.otherName || "Other", p.other]] as [string, number][]).filter(([, v]) => v > 0);
export const netShare = (i: Pick<Invoice, "subtotal" | "discount" | "total">) => (i.subtotal - i.discount) / i.total;
const methods = ["Cash", "Bank transfer", "Cheque", "eSewa or Khalti", "Other"];

function percentOf(value: unknown) {
  const clean = String(value ?? "").replace(/[%\s]/g, "");
  if (!clean) return null;
  if (!/^\d{1,2}(\.\d{1,3})?$/.test(clean) || Number(clean) > 50) throw new Problem("Check the TDS percent.");
  return Number(clean);
}
const rupees = (value: number) => (value / 100).toLocaleString("en-IN");

/** Money from a client. Returns the payment; its receipt is made right away. */
export function receivePayment(user: User, invoice: number, input: ReceiveInput): number {
  if (levelOf(user, "money") < 2) throw new Problem("Only people who record payments can do this.");
  const key = String(input.key ?? "");
  if (!/^[\w-]{10,60}$/.test(key)) throw new Problem("Reload the page and try again.");
  const id = together(() => {
    // Pressed twice: it is the same payment
    const known = one<{ id: number }>("SELECT id FROM payments WHERE key = ?", key);
    if (known) return known.id;
    const paidOn = day(input.paidOn, "Date received", true);
    const method = methods.includes(String(input.method)) ? String(input.method) : "Other";
    const note = text(input.note, "Note", 200);
    const found = getInvoice(user, invoice);
    if (!found) throw new Problem("This invoice was not found.");
    if (found.invoice.cancelled !== null) throw new Problem("This invoice is cancelled.");
    if (found.invoice.total <= found.invoice.paid) throw new Problem("This invoice is already paid.");
    const wanted = (Array.isArray(input.dues) ? input.dues : []).map(Number);
    const older = found.dues.filter((d) => wanted.includes(d.id));
    if (older.length !== new Set(wanted).size) throw new Problem("One of the past due invoices is not open any more. Reload the page.");
    if (older.some((d) => !getInvoice(user, d.id))) throw new Problem("One of the past due invoices is from another department.");
    const open = [...older, { id: invoice, number: found.invoice.number, balance: found.invoice.total - found.invoice.paid, net: netShare(found.invoice) }];
    const balance = open.reduce((t, o) => t + o.balance, 0);
    const shown = (value: number) => cash(value, found.invoice.currency);
    const npr = found.invoice.currency !== "NPR" && String(input.npr ?? "").trim() ? paisa(input.npr, "In rupees") : null;
    const percent = input.tdsAs !== "rupees";
    const rate = percent ? percentOf(input.tds) : null;
    const fee = paisa(input.fee, "Bank fee"), other = paisa(input.other, "Something else"), otherName = text(input.otherName, "Name", 40);
    if (other && !otherName) throw new Problem("Write what the other amount is for.");
    const typed = String(input.amount ?? "").trim();
    const sum = countPayment({ received: typed ? paisa(typed, "Received") : null, rate, tds: percent ? 0 : paisa(input.tds, "TDS"), fee, other }, open);
    if (sum.received < 0 || sum.total > balance) throw new Problem(`Together this is more than what is still to pay, ${shown(balance)}. Check the amounts.`);
    if (sum.total <= 0) throw new Problem("Write an amount.");
    // One row for each invoice it pays, so every invoice keeps its own balance. They share one receipt.
    const paid = open.map((o, i) => ({ ...o, ...sum.each[i] })).filter((o) => o.amount > 0);
    if (paid.reduce((t, o) => t + o.fee + o.other + o.tds, 0) !== sum.tds + fee + other) throw new Problem("TDS and fees are more than the payment. Check the amounts.");
    let nprLeft = npr ?? 0;
    const ids = paid.map((o, i) => {
      const share = npr === null ? null : i === paid.length - 1 ? nprLeft : Math.round((npr * (o.amount - o.tds - o.fee - o.other)) / (sum.received || 1));
      nprLeft -= share ?? 0;
      return Number(run("INSERT INTO payments (direction, invoice_ref, amount, tds, fee, other, other_name, npr, key, paid_on, method, note, by, by_id, at) VALUES ('in', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", o.id, o.amount, o.tds, o.fee, o.other, o.other ? otherName : "", share, i ? `${key}+${i}` : key, paidOn, method, note, user.name, user.id, Date.now()).lastInsertRowid);
    });
    const made = ids[0];
    // The percent is filled in the next time for this client
    if (percent) run("UPDATE clients SET tds = ? WHERE id = ?", rate ? String(rate) : "", found.invoice.clientId);
    const parts = [sum.tds && `TDS ${shown(sum.tds)}`, fee && `bank fee ${shown(fee)}`, other && `${otherName} ${shown(other)}`].filter(Boolean);
    log(user.name, `Received ${shown(sum.received)} for ${paid.map((o) => o.number).join(" and ")}${parts.length ? ` (and ${parts.join(", ")})` : ""}`);
    return made;
  });
  makeReceipt(user, id, input.style);
  return id;
}
/** All rows of one payment. It has more than one when it also paid older invoices. */
const rowsOf = (p: { id: number; key: string | null; receipt_id: number | null }) => all<{ id: number; invoice_ref: number }>("SELECT id, invoice_ref FROM payments WHERE id = ? OR (? IS NOT NULL AND receipt_id = ?) OR (? IS NOT NULL AND substr(key, 1, instr(key || '+', '+') - 1) = ?) ORDER BY id", p.id, p.receipt_id, p.receipt_id, p.key, (p.key ?? "").split("+")[0]);
/** A receipt has its own number, like every paper that leaves the office */
export function makeReceipt(user: User, id: number, style?: string) {
  if (levelOf(user, "money") < 2) throw new Problem("Only people who record payments can do this.");
  const p = one<{ id: number; key: string | null; invoice_ref: number; paid_on: string; receipt_id: number | null }>("SELECT id, key, invoice_ref, paid_on, receipt_id FROM payments WHERE id = ? AND direction = 'in'", id);
  const found = p && getInvoice(user, p.invoice_ref);
  if (!found) throw new Problem("This payment was not found.");
  if (p.receipt_id) return;
  const rows = rowsOf(p);
  const numbers = rows.map((r) => getInvoice(user, r.invoice_ref)?.invoice.number).filter(Boolean);
  const made = makeReference(user, { department: found.invoice.departmentId, type: "REC", date: p.paid_on, title: `Receipt for ${numbers.join(" and ")}`.slice(0, 200), recipient: found.invoice.client, note: "", style }, true);
  for (const r of rows) run("UPDATE payments SET receipt_id = ? WHERE id = ? AND receipt_id IS NULL", made.id, r.id);
}
/** One payment with everything that is printed on its receipt */
export function getReceipt(user: User, id: number) {
  const p = one<{ id: number; key: string | null; invoice_ref: number; receipt_id: number | null }>("SELECT id, key, invoice_ref, receipt_id FROM payments WHERE id = ? AND direction = 'in'", id);
  const found = p?.receipt_id ? getInvoice(user, p.invoice_ref) : null;
  if (!p || !found) return null;
  const covers = rowsOf(p).flatMap((r) => {
    const f = getInvoice(user, r.invoice_ref);
    const at = f ? f.payments.findIndex((x) => x.id === r.id) : -1;
    if (!f || at < 0) return [];
    // What was paid until this payment, so an old receipt never changes
    const paidUntil = f.payments.slice(0, at + 1).reduce((t, x) => t + x.amount, 0);
    return [{ payment: f.payments[at], number: f.invoice.number, total: f.invoice.total, now: f.payments[at].amount, paidUntil, left: f.invoice.total - paidUntil }];
  });
  const sum = (key: "amount" | "tds" | "fee" | "other") => covers.reduce((t, c) => t + c.payment[key], 0);
  const payment: Payment = { ...found.payments.find((x) => x.id === id)!, amount: sum("amount"), tds: sum("tds"), fee: sum("fee"), other: sum("other"), otherName: covers.find((c) => c.payment.otherName)?.payment.otherName ?? "" };
  return { ...found, payment, covers, left: covers.reduce((t, c) => t + c.left, 0) };
}
export function payBill(user: User, id: number, input: PaymentInput) {
  if (levelOf(user, "money") < 2) throw new Problem("Only people who record payments can pay bills.");
  together(() => {
    const amount = paisa(input.amount, "Amount");
    if (amount <= 0) throw new Problem("Write an amount.");
    const paidOn = day(input.paidOn, "Date paid", true);
    const method = methods.includes(String(input.method)) ? String(input.method) : "Other";
    const note = text(input.note, "Note", 200);
    const bill = getBill(user, id);
    if (!bill) throw new Problem("This bill was not found.");
    const balance = bill.amount - bill.paid;
    if (amount > balance) throw new Problem(`The balance is only ${rupees(balance)}. Write a smaller amount.`);
    run("INSERT INTO payments (direction, bill_id, amount, paid_on, method, note, by, by_id, at) VALUES ('out', ?, ?, ?, ?, ?, ?, ?, ?)", id, amount, paidOn, method, note, user.name, user.id, Date.now());
    log(user.name, `Paid ${amount / 100} for the bill from ${bill.vendor}`);
  });
}

/** For a payment that was typed in by mistake. The reason stays in the activity. */
export function removePayment(user: User, id: number, reason: string) {
  if (levelOf(user, "money") < 3) throw new Problem("Your role does not allow this.");
  const why = text(reason, "Reason", 200);
  if (!why) throw new Problem("Write why the payment is removed.");
  const found = one<{ id: number; key: string | null; amount: number; invoice_ref: number | null; bill_id: number | null; receipt_id: number | null }>("SELECT id, key, amount, invoice_ref, bill_id, receipt_id FROM payments WHERE id = ?", id);
  if (!found) throw new Problem("This payment was not found.");
  // Money that paid more than one invoice goes away as a whole, because it has one receipt
  const rows = found.invoice_ref ? rowsOf(found) : [];
  const of = found.invoice_ref ? rows.map((r) => getInvoice(user, r.invoice_ref)?.invoice.number).filter(Boolean).join(" and ") : getBill(user, found.bill_id!)?.vendor;
  if (!of) throw new Problem("This payment was not found.");
  const amount = rows.length ? one<{ t: number }>(`SELECT SUM(amount) AS t FROM payments WHERE id IN (${rows.map((r) => r.id).join(",")})`)!.t : found.amount;
  together(() => { for (const r of rows.length ? rows : [{ id }]) run("DELETE FROM payments WHERE id = ?", r.id); });
  if (found.receipt_id) run("UPDATE reference_numbers SET cancelled = ? WHERE id = ? AND cancelled IS NULL", why, found.receipt_id);
  log(user.name, `Removed a payment of ${amount / 100} for ${of}: ${why}`);
}

// ----- Vendors -----

export type VendorInput = { name: string; contact: string; email: string; phone: string; address: string; pan: string; notes: string };
export function listVendors(user: User): Vendor[] {
  if (levelOf(user, "money") < 1) return [];
  return all<Vendor>("SELECT v.id, v.name, v.contact, v.email, v.phone, v.address, v.pan, v.notes, (SELECT COUNT(*) FROM bills b WHERE b.vendor_id = v.id) AS bills FROM vendors v ORDER BY v.name COLLATE NOCASE");
}
export function saveVendor(user: User, id: number | null, input: VendorInput): number {
  if (levelOf(user, "money") < 1) throw new Problem("Your role does not allow this.");
  const name = text(input.name, "Name of the vendor", 160);
  if (name.length < 2) throw new Problem("Write the name of the vendor.");
  const email = text(input.email, "Email", 160);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Problem("Check the email address.");
  const pan = text(input.pan, "PAN", 20);
  if (pan && !/^\d{6,12}$/.test(pan)) throw new Problem("Check the PAN number. It has only digits.");
  const v = [name, text(input.contact, "Contact person", 120), email, text(input.phone, "Phone", 60), text(input.address, "Address", 300), pan, text(input.notes, "Notes", 2000)];
  if (id === null) {
    const made = Number(run("INSERT INTO vendors (name, contact, email, phone, address, pan, notes, by, by_id, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", ...v, user.name, user.id, Date.now()).lastInsertRowid);
    log(user.name, `Added the vendor ${name}`);
    return made;
  }
  if (!one("SELECT id FROM vendors WHERE id = ?", id)) throw new Problem("This vendor was not found.");
  run("UPDATE vendors SET name = ?, contact = ?, email = ?, phone = ?, address = ?, pan = ?, notes = ? WHERE id = ?", ...v, id);
  log(user.name, `Changed the vendor ${name}`);
  return id;
}
export function removeVendor(user: User, id: number) {
  if (levelOf(user, "money") < 3) throw new Problem("Your role does not allow this.");
  if (one("SELECT 1 FROM bills WHERE vendor_id = ? LIMIT 1", id)) throw new Problem("This vendor has bills, so it stays on record.");
  const gone = one<{ name: string }>("SELECT name FROM vendors WHERE id = ?", id);
  run("DELETE FROM vendors WHERE id = ?", id);
  if (gone) log(user.name, `Removed the vendor ${gone.name}`);
}

// ----- Bills from vendors -----

export type BillInput = { vendor: number; date: string; due?: string; billNo?: string; description: string; amount: string | number; vat?: string | number };
const billSelect = "SELECT b.id, v.name AS vendor, b.vendor_id AS vendorId, d.name AS department, b.department_id AS departmentId, b.date, b.due, b.bill_no AS billNo, b.description, b.amount, b.vat, (SELECT COALESCE(SUM(p.amount), 0) FROM payments p WHERE p.bill_id = b.id) AS paid, b.by, b.by_id AS byId FROM bills b JOIN vendors v ON v.id = b.vendor_id JOIN departments d ON d.id = b.department_id";
export function listBills(user: User): Bill[] {
  if (levelOf(user, "money") < 1) return [];
  return seeAll(user) ? all<Bill>(`${billSelect} ORDER BY b.id DESC LIMIT 500`) : all<Bill>(`${billSelect} WHERE b.department_id = ? ORDER BY b.id DESC LIMIT 500`, user.department ?? -1);
}
function getBill(user: User, id: number): Bill | null {
  const row = one<Bill>(`${billSelect} WHERE b.id = ?`, id);
  return row && mine(user, row.departmentId) ? row : null;
}
export function makeBill(user: User, input: BillInput): number {
  if (levelOf(user, "money") < 1) throw new Problem("Your role does not allow this.");
  if (!user.department) throw new Problem("You are not in a department yet. Ask an admin to choose one for you under People.");
  if (!one("SELECT id FROM vendors WHERE id = ?", Number(input.vendor))) throw new Problem("Choose a vendor.");
  const date = day(input.date, "Bill date", true);
  const due = day(input.due, "Due date");
  const description = text(input.description, "What the bill is for", 200);
  if (description.length < 2) throw new Problem("Write what the bill is for.");
  const amount = paisa(input.amount, "Amount");
  if (amount <= 0) throw new Problem("Write the amount of the bill.");
  const vat = input.vat ? paisa(input.vat, "VAT") : 0;
  if (vat > amount) throw new Problem("The VAT cannot be more than the amount.");
  // The amount is the total on the vendor's bill, VAT included; VAT is only kept for the records
  return Number(run("INSERT INTO bills (vendor_id, department_id, date, due, bill_no, description, amount, vat, by, by_id, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", Number(input.vendor), user.department, date, due, text(input.billNo, "Bill number", 60), description, amount, vat, user.name, user.id, Date.now()).lastInsertRowid);
}
export function removeBill(user: User, id: number) {
  if (levelOf(user, "money") < 3) throw new Problem("Your role does not allow this.");
  const bill = getBill(user, id);
  if (!bill) throw new Problem("This bill was not found.");
  if (one("SELECT 1 FROM payments WHERE bill_id = ? LIMIT 1", id)) throw new Problem("This bill has payments, so it stays on record.");
  run("DELETE FROM bills WHERE id = ?", id);
  log(user.name, `Removed the bill from ${bill.vendor}`);
}
export { methods as paymentMethods };
