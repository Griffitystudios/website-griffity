import "server-only";
import { levelOf, type User } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { log } from "@/lib/cms/db";
import { all, one, run, together } from "./db";
import { paisa } from "./payroll";
import { makeReference, today } from "./references";
import { getSetting, vatOn } from "./settings";

// Money is kept in paisa (whole numbers). VAT is 13% in Nepal.
export const VAT_RATE = 0.13;
export type Line = { description: string; /** Small text under it */ detail?: string; qty: number; rate: number; amount: number };
export type Invoice = { id: number; number: string; date: string; due: string; client: string; clientId: number; department: string; departmentId: number; subtotal: number; discount: number; vat: number; total: number; vatOn: boolean; paid: number; cancelled: string | null; by: string; byId: number };
type InvoiceRow = Omit<Invoice, "vatOn"> & { vatOn: number };
export type Vendor = { id: number; name: string; contact: string; email: string; phone: string; address: string; pan: string; notes: string; bills: number };
export type Bill = { id: number; vendor: string; vendorId: number; department: string; departmentId: number; date: string; due: string; billNo: string; description: string; amount: number; vat: number; paid: number; by: string; byId: number };
export type Payment = { id: number; /** Its number in the register, empty for payments from before receipts */ receipt: string | null; amount: number; paidOn: string; method: string; note: string; by: string };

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
export type InvoiceInput = { client: number; date: string; due?: string; lines: LineInput[]; discount?: string | number; quote?: number | null };

/** Lines, discount and VAT, the same way for invoices and quotations */
export function addUp(input: { lines: LineInput[]; discount?: string | number }, date: string) {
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
  const discount = input.discount ? paisa(input.discount, "Discount") : 0;
  if (subtotal - discount <= 0) throw new Problem("The total must be more than zero.");
  const on = vatOn(date);
  const vat = on ? Math.round((subtotal - discount) * VAT_RATE) : 0;
  return { lines, subtotal, discount, on, vat, total: subtotal - discount + vat };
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
  const { lines, subtotal, discount, on, vat, total } = addUp(input, date);
  const quote = input.quote ? (one<{ id: number }>("SELECT reference_id AS id FROM quotes WHERE reference_id = ? AND client_id = ?", Number(input.quote), client.id)?.id ?? null) : null;
  const made = makeReference(user, { department: client.departmentId, type: "INV", date, title: `${on ? "Tax invoice" : "Invoice"} for ${client.name}`.slice(0, 200), recipient: client.name, note: "" }, true);
  run("INSERT INTO invoices (reference_id, client_id, due, lines, subtotal, discount, vat, total, vat_on, quote_id, by, by_id, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", made.id, client.id, due, JSON.stringify(lines), subtotal, discount, vat, total, on ? 1 : 0, quote, user.name, user.id, Date.now());
  if (quote) run("UPDATE quotes SET answer = 'accepted' WHERE reference_id = ?", quote);
  return { id: made.id, number: made.number };
}

const invoiceSelect = "SELECT r.id, r.number, r.date, i.due, c.name AS client, c.id AS clientId, d.name AS department, r.department_id AS departmentId, i.subtotal, i.discount, i.vat, i.total, i.vat_on AS vatOn, (SELECT COALESCE(SUM(p.amount), 0) FROM payments p WHERE p.invoice_ref = r.id) AS paid, r.cancelled, r.by, r.by_id AS byId FROM invoices i JOIN reference_numbers r ON r.id = i.reference_id JOIN clients c ON c.id = i.client_id JOIN departments d ON d.id = r.department_id";

export function listInvoices(user: User): Invoice[] {
  if (levelOf(user, "money") < 1) return [];
  const rows = seeAll(user) ? all<InvoiceRow>(`${invoiceSelect} ORDER BY r.id DESC LIMIT 500`) : all<InvoiceRow>(`${invoiceSelect} WHERE r.department_id = ? ORDER BY r.id DESC LIMIT 500`, user.department ?? -1);
  return rows.map((r) => ({ ...r, vatOn: r.vatOn === 1 }));
}

export function getInvoice(user: User, id: number) {
  const row = one<InvoiceRow>(`${invoiceSelect} WHERE r.id = ?`, id);
  if (!row || !mine(user, row.departmentId)) return null;
  const lines = JSON.parse(one<{ lines: string }>("SELECT lines FROM invoices WHERE reference_id = ?", id)!.lines) as Line[];
  const payments = all<Payment>("SELECT p.id, p.amount, p.paid_on AS paidOn, p.method, p.note, p.by, r.number AS receipt FROM payments p LEFT JOIN reference_numbers r ON r.id = p.receipt_id WHERE p.direction = 'in' AND p.invoice_ref = ? ORDER BY p.paid_on, p.id", id);
  const client = one<{ address: string; pan: string; contact: string }>("SELECT address, pan, contact FROM clients WHERE id = ?", row.clientId)!;
  return { invoice: { ...row, vatOn: row.vatOn === 1 }, lines, payments, client, paper: getSetting("paper"), vat: getSetting("vat") };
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
const methods = ["Cash", "Bank transfer", "Cheque", "eSewa or Khalti", "Other"];

function recordPayment(user: User, direction: "in" | "out", target: { invoice?: number; bill?: number }, input: PaymentInput) {
  return together(() => {
    const amount = paisa(input.amount, "Amount");
    if (amount <= 0) throw new Problem("Write an amount.");
    const paidOn = day(input.paidOn, "Date paid", true);
    const method = methods.includes(String(input.method)) ? String(input.method) : "Other";
    const note = text(input.note, "Note", 200);
    if (direction === "in") {
      const found = getInvoice(user, target.invoice!);
      if (!found) throw new Problem("This invoice was not found.");
      if (found.invoice.cancelled !== null) throw new Problem("This invoice is cancelled.");
      const balance = found.invoice.total - found.invoice.paid;
      if (amount > balance) throw new Problem(`The balance is only ${(balance / 100).toLocaleString("en-IN")}. Write a smaller amount.`);
      const id = Number(run("INSERT INTO payments (direction, invoice_ref, amount, paid_on, method, note, by, by_id, at) VALUES ('in', ?, ?, ?, ?, ?, ?, ?, ?)", target.invoice!, amount, paidOn, method, note, user.name, user.id, Date.now()).lastInsertRowid);
      log(user.name, `Received ${amount / 100} for ${found.invoice.number}`);
      return id;
    } else {
      const bill = getBill(user, target.bill!);
      if (!bill) throw new Problem("This bill was not found.");
      const balance = bill.amount - bill.paid;
      if (amount > balance) throw new Problem(`The balance is only ${(balance / 100).toLocaleString("en-IN")}. Write a smaller amount.`);
      run("INSERT INTO payments (direction, bill_id, amount, paid_on, method, note, by, by_id, at) VALUES ('out', ?, ?, ?, ?, ?, ?, ?, ?)", target.bill!, amount, paidOn, method, note, user.name, user.id, Date.now());
      log(user.name, `Paid ${amount / 100} for the bill from ${bill.vendor}`);
      return 0;
    }
  });
}
export const receivePayment = (user: User, invoice: number, input: PaymentInput) => {
  if (levelOf(user, "money") < 2) throw new Problem("Only people who record payments can do this.");
  makeReceipt(user, recordPayment(user, "in", { invoice }, input));
};
/** A receipt has its own number, like every paper that leaves the office */
export function makeReceipt(user: User, id: number) {
  if (levelOf(user, "money") < 2) throw new Problem("Only people who record payments can do this.");
  const p = one<{ invoice_ref: number; paid_on: string; receipt_id: number | null }>("SELECT invoice_ref, paid_on, receipt_id FROM payments WHERE id = ? AND direction = 'in'", id);
  const found = p && getInvoice(user, p.invoice_ref);
  if (!found) throw new Problem("This payment was not found.");
  if (p.receipt_id) return;
  const made = makeReference(user, { department: found.invoice.departmentId, type: "REC", date: p.paid_on, title: `Receipt for ${found.invoice.number}`, recipient: found.invoice.client, note: "" }, true);
  run("UPDATE payments SET receipt_id = ? WHERE id = ? AND receipt_id IS NULL", made.id, id);
}
/** One payment with everything that is printed on its receipt */
export function getReceipt(user: User, id: number) {
  const p = one<{ invoice_ref: number; receipt_id: number | null }>("SELECT invoice_ref, receipt_id FROM payments WHERE id = ? AND direction = 'in'", id);
  const found = p?.receipt_id ? getInvoice(user, p.invoice_ref) : null;
  if (!found) return null;
  const at = found.payments.findIndex((x) => x.id === id);
  // What was paid until this payment, so an old receipt never changes
  return { ...found, payment: found.payments[at], paidUntil: found.payments.slice(0, at + 1).reduce((t, x) => t + x.amount, 0) };
}
export const payBill = (user: User, bill: number, input: PaymentInput) => {
  if (levelOf(user, "money") < 2) throw new Problem("Only people who record payments can pay bills.");
  recordPayment(user, "out", { bill }, input);
};

/** For a payment that was typed in by mistake. The reason stays in the activity. */
export function removePayment(user: User, id: number, reason: string) {
  if (levelOf(user, "money") < 3) throw new Problem("Your role does not allow this.");
  const why = text(reason, "Reason", 200);
  if (!why) throw new Problem("Write why the payment is removed.");
  const found = one<{ amount: number; invoice_ref: number | null; bill_id: number | null; receipt_id: number | null }>("SELECT amount, invoice_ref, bill_id, receipt_id FROM payments WHERE id = ?", id);
  if (!found) throw new Problem("This payment was not found.");
  const of = found.invoice_ref ? getInvoice(user, found.invoice_ref)?.invoice.number : getBill(user, found.bill_id!)?.vendor;
  if (!of) throw new Problem("This payment was not found.");
  run("DELETE FROM payments WHERE id = ?", id);
  if (found.receipt_id) run("UPDATE reference_numbers SET cancelled = ? WHERE id = ? AND cancelled IS NULL", why, found.receipt_id);
  log(user.name, `Removed a payment of ${found.amount / 100} for ${of}: ${why}`);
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
