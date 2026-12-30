import "server-only";
import { levelOf, type User } from "@/lib/admin/auth";
import { all } from "./db";

// Reports only count what the person is allowed to see. Money and payroll reports need their own level.
const money = (paisa: number) => paisa;
const mineOnly = (user: User, level: number, column: string) => (levelOf(user, "money") >= level ? { sql: "", args: [] as (number | string)[] } : { sql: ` AND ${column} = ?`, args: [user.department ?? -1] });

/** Everything in rupees. Other currencies count with the rate of their invoice, or what the bank really gave. */
export function moneyByMonth(user: User, year: string) {
  if (levelOf(user, "money") < 1) return null;
  const inv = mineOnly(user, 2, "r.department_id");
  const invoiced = all<{ m: string; total: number }>(`SELECT substr(r.date, 6, 2) AS m, SUM(ROUND(i.total * i.fx)) AS total FROM invoices i JOIN reference_numbers r ON r.id = i.reference_id WHERE r.cancelled IS NULL AND substr(r.date, 1, 4) = ?${inv.sql} GROUP BY m`, year, ...inv.args);
  // TDS and bank fees never arrived, so they are not in here
  const received = all<{ m: string; total: number }>(`SELECT substr(p.paid_on, 6, 2) AS m, SUM(COALESCE(p.npr, ROUND((p.amount - p.tds - p.fee - p.other) * i.fx))) AS total FROM payments p JOIN invoices i ON i.reference_id = p.invoice_ref JOIN reference_numbers r ON r.id = i.reference_id WHERE p.direction = 'in' AND substr(p.paid_on, 1, 4) = ?${inv.sql} GROUP BY m`, year, ...inv.args);
  const bills = mineOnly(user, 2, "b.department_id");
  const billed = all<{ m: string; total: number }>(`SELECT substr(b.date, 6, 2) AS m, SUM(b.amount) AS total FROM bills b WHERE substr(b.date, 1, 4) = ?${bills.sql} GROUP BY m`, year, ...bills.args);
  const paidOut = all<{ m: string; total: number }>(`SELECT substr(p.paid_on, 6, 2) AS m, SUM(p.amount) AS total FROM payments p JOIN bills b ON b.id = p.bill_id WHERE p.direction = 'out' AND substr(p.paid_on, 1, 4) = ?${bills.sql} GROUP BY m`, year, ...bills.args);
  const pick = (rows: { m: string; total: number }[], m: string) => money(rows.find((r) => r.m === m)?.total ?? 0);
  const months = Array.from({ length: 12 }, (_, i) => {
    const m = String(i + 1).padStart(2, "0");
    return { month: m, invoiced: pick(invoiced, m), received: pick(received, m), billed: pick(billed, m), paid: pick(paidOut, m) };
  });
  return { months, totals: months.reduce((t, r) => ({ invoiced: t.invoiced + r.invoiced, received: t.received + r.received, billed: t.billed + r.billed, paid: t.paid + r.paid }), { invoiced: 0, received: 0, billed: 0, paid: 0 }) };
}

/** `own` is in the currency of the invoice, `balance` in rupees */
export function outstanding(user: User) {
  if (levelOf(user, "money") < 1) return [];
  const inv = mineOnly(user, 2, "r.department_id");
  return all<{ number: string; client: string; due: string; balance: number; currency: string; fx: number }>(`SELECT r.number, c.name AS client, i.due, i.currency, i.fx, (i.total - COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.invoice_ref = r.id), 0)) AS balance FROM invoices i JOIN reference_numbers r ON r.id = i.reference_id JOIN clients c ON c.id = i.client_id WHERE r.cancelled IS NULL AND balance > 0${inv.sql} ORDER BY i.due = '', i.due, r.id`, ...inv.args).map(({ fx, ...r }) => ({ ...r, own: r.balance, balance: Math.round(r.balance * fx) }));
}

export function projectsByStatus(user: User) {
  if (levelOf(user, "work") < 1) return null;
  const scope = levelOf(user, "work") >= 2 ? { sql: "", args: [] as (number | string)[] } : { sql: " WHERE p.department_id = ?", args: [user.department ?? -1] };
  return all<{ status: string; count: number }>(`SELECT p.status, COUNT(*) AS count FROM projects p${scope.sql} GROUP BY p.status ORDER BY count DESC`, ...scope.args);
}

export function lettersByKind(user: User, year: string) {
  if (levelOf(user, "letters") < 1) return null;
  const scope = levelOf(user, "letters") >= 2 ? { sql: "", args: [] as (number | string)[] } : { sql: " AND r.department_id = ?", args: [user.department ?? -1] };
  return all<{ type: string; name: string; count: number }>(`SELECT r.type, t.name, COUNT(*) AS count FROM docs l JOIN reference_numbers r ON r.id = l.reference_id AND l.kind = 'letter' AND l.version = 1 JOIN reference_types t ON t.code = r.type WHERE substr(r.date, 1, 4) = ?${scope.sql} GROUP BY r.type ORDER BY count DESC`, year, ...scope.args);
}

export function payrollByMonth(user: User, year: string) {
  if (levelOf(user, "payroll") < 2 && levelOf(user, "overview") < 1) return null;
  const rows = all<{ month: string; slips: string }>("SELECT m.month, p.final AS slips FROM pay_months m JOIN pay_slips p ON p.month = m.month WHERE m.state = 'paid' AND substr(m.month, 1, 4) = ? AND p.final IS NOT NULL", year);
  const byMonth = new Map<string, { month: string; people: number; net: number; cost: number }>();
  for (const r of rows) {
    const slip = JSON.parse(r.slips) as { net: number; earned: number; companySsf: number };
    const row = byMonth.get(r.month) ?? { month: r.month.slice(5), people: 0, net: 0, cost: 0 };
    row.people += 1; row.net += slip.net; row.cost += slip.earned + slip.companySsf;
    byMonth.set(r.month, row);
  }
  return [...byMonth.values()].sort((a, b) => a.month.localeCompare(b.month)).map((r) => ({ ...r, net: money(r.net), cost: money(r.cost) }));
}
