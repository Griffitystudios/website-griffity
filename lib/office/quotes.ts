import "server-only";
import { levelOf, type User } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { log } from "@/lib/cms/db";
import { all, one, run } from "./db";
import { addUp, clientFor, dayField, ownDepartment, textField, type Discount, type InCurrency, type Line, type LineInput } from "./money";
import { makeReference } from "./references";

// Quotations: what a client is offered. They take their number from the register, and can become an invoice.

export type Step = { share: number; when: string };
export type Quote = { id: number; number: string; date: string; until: string; client: string; clientId: number; department: string; departmentId: number; lines: Line[]; discount: number; subtotal: number; vat: number; total: number; vatOn: boolean; currency: string; fx: number; off: string; plan: Step[]; notes: string; answer: "" | "accepted" | "declined"; cancelled: string | null; invoice: number | null; by: string; byId: number };
export type QuoteInput = { client: number; date: string; until: string; lines: LineInput[]; plan: { share: string; when: string }[]; notes: string; style?: string } & Discount & InCurrency;

type Raw = Omit<Quote, "lines" | "plan" | "vatOn"> & { lines: string; plan: string; vatOn: number };
const select = "SELECT r.id, r.number, r.date, q.until, c.name AS client, c.id AS clientId, d.name AS department, r.department_id AS departmentId, q.lines, q.discount, q.subtotal, q.vat, q.total, q.vat_on AS vatOn, q.currency, q.fx, q.off, q.plan, q.notes, q.answer, r.cancelled, (SELECT i.reference_id FROM invoices i JOIN reference_numbers x ON x.id = i.reference_id WHERE i.quote_id = r.id AND x.cancelled IS NULL ORDER BY i.reference_id DESC LIMIT 1) AS invoice, r.by, r.by_id AS byId FROM quotes q JOIN reference_numbers r ON r.id = q.reference_id JOIN clients c ON c.id = q.client_id JOIN departments d ON d.id = r.department_id";
const shape = (r: Raw): Quote => ({ ...r, lines: JSON.parse(r.lines), plan: JSON.parse(r.plan), vatOn: r.vatOn === 1 });

export const listQuotes = (user: User) => (levelOf(user, "money") >= 2 ? all<Raw>(`${select} ORDER BY r.id DESC LIMIT 500`) : all<Raw>(`${select} WHERE r.department_id = ? ORDER BY r.id DESC LIMIT 500`, user.department ?? -1)).map(shape);
export function getQuote(user: User, id: number) {
  const row = levelOf(user, "money") >= 1 ? one<Raw>(`${select} WHERE r.id = ?`, id) : undefined;
  if (!row || !ownDepartment(user, row.departmentId)) return null;
  return { quote: shape(row), client: one<{ address: string; pan: string; contact: string }>("SELECT address, pan, contact FROM clients WHERE id = ?", row.clientId)! };
}

export function makeQuote(user: User, input: QuoteInput) {
  const client = clientFor(user, input.client);
  const date = dayField(input.date, "Date", true);
  const until = dayField(input.until, "Valid until");
  if (until && until < date) throw new Problem("“Valid until” is before the date of the quotation.");
  const { currency, fx, off, lines, subtotal, discount, on, vat, total } = addUp(input, date);
  const plan: Step[] = (Array.isArray(input.plan) ? input.plan : []).slice(0, 6).filter((p) => String(p.share).trim() || String(p.when).trim()).map((p) => {
    const share = Number(String(p.share).replace("%", ""));
    const when = textField(p.when, "Payment", 120);
    if (!(share > 0 && share <= 100) || !when) throw new Problem("Fill in how much and when for every payment, or empty the line.");
    return { share, when };
  });
  if (plan.length && Math.abs(plan.reduce((t, p) => t + p.share, 0) - 100) > 0.01) throw new Problem("The payments have to add up to 100%.");
  const notes = String(input.notes ?? "").replace(/\r\n?/g, "\n").split("\n").map((l) => l.trim()).filter(Boolean).join("\n");
  if (notes.length > 800) throw new Problem("“Good to know” is too long.");
  const made = makeReference(user, { department: client.departmentId, type: "QUO", date, title: `Quotation for ${client.name}`.slice(0, 200), recipient: client.name, note: "", style: input.style }, true);
  run("INSERT INTO quotes (reference_id, client_id, until, lines, discount, subtotal, vat, total, vat_on, currency, fx, off, plan, notes, by, by_id, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", made.id, client.id, until, JSON.stringify(lines), discount, subtotal, vat, total, on ? 1 : 0, currency, fx, off, JSON.stringify(plan), notes, user.name, user.id, Date.now());
  return made.id;
}
function change(user: User, id: number) {
  const found = getQuote(user, id)?.quote;
  if (!found) throw new Problem("This quotation was not found.");
  if (found.cancelled !== null) throw new Problem("This quotation is cancelled.");
  if (levelOf(user, "money") < 2 && found.byId !== user.id) throw new Problem("Only the person who made it can change it.");
  return found;
}
export function answerQuote(user: User, id: number, answer: string) {
  const q = change(user, id);
  if (!["", "accepted", "declined"].includes(answer)) throw new Problem("Choose an answer.");
  run("UPDATE quotes SET answer = ? WHERE reference_id = ?", answer, id);
  log(user.name, `Quotation ${q.number}: ${answer || "waiting for an answer"}`);
}
export function cancelQuote(user: User, id: number, reason: string) {
  const q = change(user, id);
  if (q.invoice) throw new Problem("An invoice was made from it, so it stays.");
  const why = textField(reason, "Reason", 200);
  if (!why) throw new Problem("Write why it is cancelled.");
  run("UPDATE reference_numbers SET cancelled = ? WHERE id = ?", why, id);
  log(user.name, `Cancelled the quotation ${q.number}: ${why}`);
}
