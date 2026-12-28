import "server-only";
import { currentUser, levelOf, type User } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { log } from "@/lib/cms/db";
import { all, one, run, together } from "./db";
import { getSetting, isDay, text } from "./settings";
import { getMembers, goodMonth, lastDay, now, openDays, payDays, type Member } from "./team";

// All money is kept in paisa (whole numbers), so sums are always exact.

export type Named = { name: string; amount: number };
export type Salary = { since: string; basic: number; allowances: Named[]; ssf: boolean; /** "auto", "none" or a fixed percent such as "15" */ tax: string };
export type PayDetails = { number: string; pan: string; ssf: string; bank: string; account: string };
export type SlipInput = { bonus: number; overtime: number; earn: number; earnNote: string; cut: number; cutNote: string; unpaid: number | null; tax: number | null; advance: number | null };
export type Days = { working: number; worked: number; paidLeave: number; unpaid: number };
export type Slip = {
  id: number; name: string; position: string; department: string; details: PayDetails; days: Days;
  earnings: Named[]; deductions: Named[]; earned: number; taken: number; net: number; companySsf: number; ssf: number; tax: number; advances: { id: number; amount: number }[];
};
export type Row = { id: number; name: string; position: string; slip: Slip | null; input: SlipInput; /** What the office worked out itself, shown next to the fields */ auto: { unpaid: number; tax: number; advance: number } };
export type State = "draft" | "approved" | "paid";
export type PayMonth = { month: string; state: State; by: string; paidOn: string | null; rows: Row[]; total: { earned: number; net: number; tax: number; ssf: number; cost: number; unpaid: number } };

// ----- Who may -----

/** Salaries need a role that allows it and a phone code, because a stolen password must not be enough. */
export function payAccess(user: User): "no" | "code" | "yes" {
  if (levelOf(user, "payroll") < 1) return "no";
  return user.codeOn ? "yes" : "code";
}
export async function payUser(level: 1 | 2 | 3): Promise<User> {
  const user = await currentUser();
  if (!user) throw new Problem("You are signed out. Sign in again.");
  if (levelOf(user, "payroll") < level) throw new Problem("Your role does not allow this.");
  if (user.mustSetCode || !user.codeOn) throw new Problem("Turn on your phone code first, in My account.");
  return user;
}
const notOwn = (user: User, id: number) => { if (user.id === id && !user.admin) throw new Problem("Someone else has to change your own pay."); };

/** "30,000.50" becomes 3000050 */
export function paisa(value: unknown, label: string): number {
  const clean = String(value ?? "").replace(/[,\s]/g, "");
  if (!clean) return 0;
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(clean)) throw new Problem(`Check “${label}”. Write an amount like 30,000.`);
  return Math.round(Number(clean) * 100);
}

// ----- Salaries -----

type SalaryRow = { user_id: number; since: string; basic: number; allowances: string; ssf: number; tax: string };
const toSalary = (r: SalaryRow): Salary => ({ since: r.since, basic: r.basic, allowances: JSON.parse(r.allowances), ssf: r.ssf === 1, tax: r.tax });
const salariesOf = () => Map.groupBy(all<SalaryRow>("SELECT user_id, since, basic, allowances, ssf, tax FROM salaries ORDER BY since DESC"), (r) => r.user_id);
const noDetails: PayDetails = { number: "", pan: "", ssf: "", bank: "", account: "" };
const detailsOf = () => new Map(all<PayDetails & { user_id: number }>("SELECT * FROM pay_details").map(({ user_id, ...d }) => [user_id, d]));

export type Advance = { id: number; day: string; amount: number; monthly: number; note: string; left: number };
const advancesOf = () => Map.groupBy(all<Advance & { user_id: number }>("SELECT a.id, a.user_id, a.day, a.amount, a.monthly, a.note, a.amount - COALESCE((SELECT SUM(p.amount) FROM advance_payments p WHERE p.advance_id = a.id), 0) AS left FROM advances a ORDER BY a.day, a.id"), (a) => a.user_id);

export type Employee = { id: number; name: string; position: string; department: string; active: boolean; salaries: Salary[]; details: PayDetails; advances: Advance[] };
export function listEmployees(): Employee[] {
  const salaries = salariesOf(), details = detailsOf(), advances = advancesOf();
  return getMembers().filter((m) => m.active || salaries.has(m.id)).map((m) => ({ id: m.id, name: m.name, position: m.position, department: m.departmentName, active: m.active, salaries: (salaries.get(m.id) ?? []).map(toSalary), details: details.get(m.id) ?? noDetails, advances: advances.get(m.id) ?? [] }));
}

const locked = (month: string) => one("SELECT month FROM pay_months WHERE month = ?", month) !== undefined;
const person = (id: number) => {
  const found = getMembers().find((m) => m.id === id);
  if (!found) throw new Problem("This person was not found.");
  return found;
};
const realMonth = (value: unknown) => {
  if (typeof value !== "string" || !/^20\d\d-(0[1-9]|1[0-2])$/.test(value)) throw new Problem("Choose the month.");
  return value;
};

export type SalaryInput = { since: string; basic: string; allowances: { name: string; amount: string }[]; ssf: boolean; tax: string; details: PayDetails };
export function saveSalary(user: User, id: number, input: SalaryInput) {
  notOwn(user, id);
  const { name } = person(id);
  const since = realMonth(input.since);
  const basic = paisa(input.basic, "Basic salary");
  if (!basic) throw new Problem("Fill in the basic salary.");
  const allowances = (Array.isArray(input.allowances) ? input.allowances : []).slice(0, 12).map((a) => ({ name: text(a.name, "Allowance", 40), amount: paisa(a.amount, a.name || "Allowance") })).filter((a) => a.amount > 0);
  if (allowances.some((a) => !a.name)) throw new Problem("Give every allowance a name.");
  const tax = String(input.tax);
  if (tax !== "auto" && tax !== "none" && !(/^\d{1,2}(\.\d)?$/.test(tax) && Number(tax) > 0)) throw new Problem("Check the tax percent.");
  const d = input.details;
  const pan = text(d.pan, "PAN", 20);
  if (pan && !/^\d{9}$/.test(pan)) throw new Problem("A PAN has 9 digits.");
  together(() => {
    const known = one<{ number: string }>("SELECT number FROM pay_details WHERE user_id = ?", id)?.number;
    let number = text(d.number, "Employee number", 20) || known;
    if (!number) {
      const code = getSetting("paper").code;
      const used = new Set(all<{ number: string }>("SELECT number FROM pay_details").map((r) => r.number));
      let n = 1;
      while (used.has(`${code}-${String(n).padStart(3, "0")}`)) n += 1;
      number = `${code}-${String(n).padStart(3, "0")}`;
    }
    if (one("SELECT user_id FROM pay_details WHERE number = ? AND user_id <> ?", number, id)) throw new Problem("Someone else has this employee number.");
    run("INSERT INTO pay_details (user_id, number, pan, ssf, bank, account) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (user_id) DO UPDATE SET number = excluded.number, pan = excluded.pan, ssf = excluded.ssf, bank = excluded.bank, account = excluded.account", id, number, pan, text(d.ssf, "SSF number", 30), text(d.bank, "Bank", 80), text(d.account, "Account number", 40));
    run("INSERT INTO salaries (user_id, since, basic, allowances, ssf, tax, by, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (user_id, since) DO UPDATE SET basic = excluded.basic, allowances = excluded.allowances, ssf = excluded.ssf, tax = excluded.tax, by = excluded.by, at = excluded.at", id, since, basic, JSON.stringify(allowances), input.ssf ? 1 : 0, tax, user.name, Date.now());
  });
  // The activity list never shows amounts
  log(user.name, `Saved the salary of ${name} from ${since}`);
}
export function removeSalary(user: User, id: number, since: string) {
  notOwn(user, id);
  const { name } = person(id);
  if (run("DELETE FROM salaries WHERE user_id = ? AND since = ?", id, String(since)).changes) log(user.name, `Removed the salary of ${name} from ${since}`);
}

export function addAdvance(user: User, id: number, input: { day: string; amount: string; monthly: string; note: string }) {
  notOwn(user, id);
  const { name } = person(id);
  if (typeof input.day !== "string" || !isDay(input.day)) throw new Problem("Choose the day.");
  const amount = paisa(input.amount, "Amount");
  if (!amount) throw new Problem("Fill in the amount.");
  const monthly = paisa(input.monthly, "Back each month") || amount;
  run("INSERT INTO advances (user_id, day, amount, monthly, note, by) VALUES (?, ?, ?, ?, ?, ?)", id, input.day, amount, Math.min(monthly, amount), text(input.note, "Note", 160), user.name);
  log(user.name, `Added a salary advance for ${name}`);
}
export function removeAdvance(user: User, advance: number) {
  const row = one<{ user_id: number }>("SELECT user_id FROM advances WHERE id = ?", advance);
  if (!row) return;
  notOwn(user, row.user_id);
  if (one("SELECT month FROM advance_payments WHERE advance_id = ?", advance)) throw new Problem("Part of this advance is already paid back, so it has to stay.");
  run("DELETE FROM advances WHERE id = ?", advance);
  log(user.name, `Removed a salary advance of ${person(row.user_id).name}`);
}

// ----- Working out one person's month -----

/** Income tax for a whole year. SSF members do not pay the first (social security tax) part. */
export function yearTax(income: number, ssf: boolean, slabs: { upTo: number | null; rate: number }[]) {
  let before = 0, tax = 0;
  slabs.forEach((s, i) => {
    const top = s.upTo === null ? Infinity : s.upTo * 100;
    if (income > before) tax += ((Math.min(income, top) - before) * (i === 0 && ssf ? 0 : s.rate)) / 100;
    before = top;
  });
  return tax;
}

const empty: SlipInput = { bonus: 0, overtime: 0, earn: 0, earnNote: "", cut: 0, cutNote: "", unpaid: null, tax: null, advance: null };
type PayDay = ReturnType<typeof payDays> extends Map<number, infer D> ? D : never;

function work(m: Member, salary: Salary, d: PayDay, input: SlipInput, advances: Advance[], details: PayDetails, month: string) {
  const rules = getSetting("pay");
  const hours = getSetting("hours");
  const working = d.working || 1;
  // Someone who joined or left during the month gets that part of the month
  const share = (amount: number) => Math.round((amount * d.employed) / working);
  const basic = share(salary.basic);
  const allowances = salary.allowances.map((a) => ({ name: a.name, amount: share(a.amount) }));
  const allowed = allowances.reduce((sum, a) => sum + a.amount, 0);
  const autoUnpaid = d.unpaidLeave + d.absent;
  const unpaidDays = Math.min(input.unpaid ?? autoUnpaid, d.employed);
  const basicOff = Math.round((salary.basic * unpaidDays) / working);
  const unpaid = Math.min(basicOff + Math.round((salary.allowances.reduce((s, a) => s + a.amount, 0) * unpaidDays) / working), basic + allowed);
  const day = (Number(hours.end.slice(0, 2)) * 60 + Number(hours.end.slice(3)) - Number(hours.start.slice(0, 2)) * 60 - Number(hours.start.slice(3))) / 60;
  const overtime = Math.round((salary.basic / working / day) * rules.overtime * input.overtime);

  const ssfBase = Math.max(0, basic - basicOff);
  const ssf = salary.ssf ? Math.round((ssfBase * rules.ssfStaff) / 100) : 0;
  const companySsf = salary.ssf ? Math.round((ssfBase * rules.ssfCompany) / 100) : 0;

  // Tax: this month's regular pay times 12, plus the extra tax that a bonus or overtime brings
  const regular = basic + allowed - unpaid;
  const extra = input.bonus + overtime + input.earn;
  let autoTax = 0;
  if (salary.tax === "auto") {
    const taxOn = (oneTime: number) => {
      const income = 12 * (regular + companySsf) + oneTime;
      const fund = Math.min(12 * (ssf + companySsf), income / 3, rules.ssfMost * 100);
      return yearTax(income - fund, salary.ssf, rules.slabs);
    };
    autoTax = Math.round(taxOn(0) / 12 + taxOn(extra) - taxOn(0));
  } else if (salary.tax !== "none") autoTax = Math.round(((regular + extra) * Number(salary.tax)) / 100);
  const tax = input.tax ?? autoTax;

  const earned = basic + allowed + overtime + input.bonus + input.earn;
  const room = Math.max(0, earned - unpaid - ssf - tax - input.cut);
  const open = advances.filter((a) => a.left > 0 && a.day <= lastDay(month));
  const due = open.reduce((sum, a) => sum + Math.min(a.monthly, a.left), 0);
  const autoAdvance = Math.min(due, room);
  // A chosen amount goes to the oldest advance first
  let rest = input.advance ?? autoAdvance;
  const parts: { id: number; amount: number }[] = [];
  for (const a of open) {
    const amount = Math.min(rest, input.advance === null ? Math.min(a.monthly, a.left) : a.left);
    if (amount > 0) parts.push({ id: a.id, amount });
    rest -= amount;
  }
  const advance = parts.reduce((sum, p) => sum + p.amount, 0);
  const earnings = [{ name: "Basic salary", amount: basic }, ...allowances, { name: `Overtime${input.overtime ? `, ${input.overtime} h` : ""}`, amount: overtime }, { name: "Bonus", amount: input.bonus }, ...(input.earn ? [{ name: input.earnNote || "Other", amount: input.earn }] : [])];
  const deductions = [{ name: "SSF, your part", amount: ssf }, { name: "Tax (TDS)", amount: tax }, { name: "Salary advance", amount: advance }, { name: `Unpaid days${unpaidDays ? `, ${unpaidDays}` : ""}`, amount: unpaid }, ...(input.cut ? [{ name: input.cutNote || "Other", amount: input.cut }] : [])];
  const taken = deductions.reduce((sum, x) => sum + x.amount, 0);
  const slip: Slip = { id: m.id, name: m.name, position: m.position, department: m.departmentName, details, days: { working: d.working, worked: d.worked, paidLeave: d.paidLeave, unpaid: unpaidDays }, earnings, deductions, earned, taken, net: earned - taken, companySsf, ssf, tax, advances: parts };
  return { slip, auto: { unpaid: autoUnpaid, tax: autoTax, advance: autoAdvance }, tooMuch: rest > 0 };
}

// ----- A month -----

type MonthRow = { month: string; state: State; by: string; paid_on: string | null };
export function getPayMonth(ym: string): PayMonth {
  const known = one<MonthRow>("SELECT * FROM pay_months WHERE month = ?", ym);
  const saved = new Map(all<{ user_id: number; input: string; final: string | null }>("SELECT user_id, input, final FROM pay_slips WHERE month = ?", ym).map((r) => [r.user_id, r]));
  let rows: Row[];
  const inputOf = (id: number): SlipInput => ({ ...empty, ...JSON.parse(saved.get(id)?.input ?? "{}") });
  if (known) {
    rows = [...saved].filter(([, r]) => r.final).map(([id, r]) => { const slip = JSON.parse(r.final!) as Slip; return { id, name: slip.name, position: slip.position, slip, input: inputOf(id), auto: { unpaid: slip.days.unpaid, tax: slip.tax, advance: 0 } }; });
  } else {
    const first = `${ym}-01`, last = lastDay(ym);
    const members = getMembers().filter((m) => (m.active ? m.level > 0 || salariesOf().has(m.id) : m.left >= first) && (!m.left || m.left >= first) && (!m.joined || m.joined <= last));
    const days = payDays(members, ym), salaries = salariesOf(), details = detailsOf(), advances = advancesOf();
    rows = members.map((m) => {
      const found = salaries.get(m.id)?.find((s) => s.since <= ym);
      const input = inputOf(m.id);
      if (!found) return { id: m.id, name: m.name, position: m.position, slip: null, input, auto: { unpaid: 0, tax: 0, advance: 0 } };
      const { slip, auto } = work(m, toSalary(found), days.get(m.id)!, input, advances.get(m.id) ?? [], details.get(m.id) ?? noDetails, ym);
      return { id: m.id, name: m.name, position: m.position, slip, input, auto };
    });
  }
  rows.sort((a, b) => a.name.localeCompare(b.name));
  const sum = (pick: (s: Slip) => number) => rows.reduce((total, r) => total + (r.slip ? pick(r.slip) : 0), 0);
  const unpaid = sum((s) => s.deductions[3].amount);
  return { month: ym, state: known?.state ?? "draft", by: known?.by ?? "", paidOn: known?.paid_on ?? null, rows, total: { earned: sum((s) => s.earned), net: sum((s) => s.net), tax: sum((s) => s.tax), ssf: sum((s) => s.ssf + s.companySsf), unpaid, cost: sum((s) => s.earned + s.companySsf) - unpaid } };
}

export type SlipForm = { bonus: string; overtime: string; earn: string; earnNote: string; cut: string; cutNote: string; unpaid: string; tax: string; advance: string };
export function saveSlip(user: User, ym: string, id: number, form: SlipForm) {
  notOwn(user, id);
  const month = realMonth(ym);
  if (locked(month)) throw new Problem("This month is already approved. Open it again to change it.");
  const row = getPayMonth(month).rows.find((r) => r.id === id);
  if (!row?.slip) throw new Problem("Save a salary for this person first.");
  const count = (value: string, label: string, most: number) => {
    const n = Number(value || 0);
    if (!Number.isFinite(n) || n < 0 || n > most) throw new Problem(`Check “${label}”.`);
    return n;
  };
  const filled = (value: string) => value !== undefined && value !== null && String(value).trim() !== "";
  const input: SlipInput = {
    bonus: paisa(form.bonus, "Bonus"), overtime: count(form.overtime, "Overtime hours", 300), earn: paisa(form.earn, "Other pay"), earnNote: text(form.earnNote, "What for", 40), cut: paisa(form.cut, "Other deduction"), cutNote: text(form.cutNote, "What for", 40),
    unpaid: filled(form.unpaid) ? count(form.unpaid, "Unpaid days", 31) : null, tax: filled(form.tax) ? paisa(form.tax, "Tax") : null, advance: filled(form.advance) ? paisa(form.advance, "Advance") : null,
  };
  const m = person(id);
  const salary = toSalary(salariesOf().get(id)!.find((s) => s.since <= month)!);
  const { slip, tooMuch } = work(m, salary, payDays([m], month).get(id)!, input, advancesOf().get(id) ?? [], noDetails, month);
  if (tooMuch) throw new Problem("The advance is more than what is still open.");
  if (slip.net < 0) throw new Problem("The deductions are more than the pay.");
  run("INSERT INTO pay_slips (user_id, month, input) VALUES (?, ?, ?) ON CONFLICT (user_id, month) DO UPDATE SET input = excluded.input", id, month, JSON.stringify(input));
  log(user.name, `Changed the pay of ${m.name} for ${month}`);
}

/** Dashain bonus: one month's basic salary, or a part of it for someone here less than a year. */
export function festivalBonus(user: User, ym: string) {
  const month = realMonth(ym);
  if (locked(month)) throw new Problem("This month is already approved. Open it again to change it.");
  const salaries = salariesOf(), end = lastDay(month);
  together(() => {
    for (const row of getPayMonth(month).rows) {
      if (!row.slip || (row.id === user.id && !user.admin)) continue;
      const m = person(row.id);
      const months = m.joined ? Math.min(12, Math.max(0, (Date.parse(end) - Date.parse(m.joined)) / (30.4375 * 86_400_000))) : 12;
      const basic = salaries.get(row.id)!.find((s) => s.since <= month)!.basic;
      run("INSERT INTO pay_slips (user_id, month, input) VALUES (?, ?, ?) ON CONFLICT (user_id, month) DO UPDATE SET input = excluded.input", row.id, month, JSON.stringify({ ...row.input, bonus: Math.round((basic * Math.floor(months)) / 12) }));
    }
  });
  log(user.name, `Added the festival bonus for ${month}`);
}

/** `net` is the total the person saw. If anything changed since, nothing is approved. */
export function approveMonth(user: User, ym: string, net: number) {
  const month = realMonth(ym);
  if (month > now().day.slice(0, 7)) throw new Problem("This month has not started yet.");
  together(() => {
    if (locked(month)) throw new Problem("This month is already approved.");
    const pay = getPayMonth(month);
    const rows = pay.rows.filter((r) => r.slip);
    if (!rows.length) throw new Problem("Nobody has a salary yet.");
    if (pay.total.net !== Number(net)) throw new Problem("The numbers changed while this page was open. Reload it and check again.");
    const minus = rows.find((r) => r.slip!.net < 0);
    if (minus) throw new Problem(`The deductions of ${minus.name} are more than the pay.`);
    run("INSERT INTO pay_months (month, state, by, at) VALUES (?, 'approved', ?, ?)", month, user.name, Date.now());
    for (const { id, slip, input } of rows) {
      run("INSERT INTO pay_slips (user_id, month, input, final) VALUES (?, ?, ?, ?) ON CONFLICT (user_id, month) DO UPDATE SET final = excluded.final", id, month, JSON.stringify(input), JSON.stringify(slip));
      for (const a of slip!.advances) run("INSERT INTO advance_payments (advance_id, month, amount) VALUES (?, ?, ?)", a.id, month, a.amount);
    }
  });
  log(user.name, `Approved the payroll of ${month}`);
}
export function reopenMonth(user: User, ym: string) {
  const month = realMonth(ym);
  const known = one<MonthRow>("SELECT * FROM pay_months WHERE month = ?", month);
  if (!known) return;
  if (known.state === "paid" && !user.admin) throw new Problem("Only an admin can open a paid month again.");
  if (one("SELECT month FROM pay_months WHERE month > ?", month)) throw new Problem("A later month is already approved. Open that one first.");
  together(() => {
    run("DELETE FROM pay_months WHERE month = ?", month);
    run("UPDATE pay_slips SET final = NULL WHERE month = ?", month);
    run("DELETE FROM advance_payments WHERE month = ?", month);
  });
  log(user.name, `Opened the payroll of ${month} again`);
}
/** Makes the payslips visible to everyone they belong to, and returns whom to email. */
export function payMonth(user: User, ym: string, day: string) {
  const month = realMonth(ym);
  if (typeof day !== "string" || !isDay(day)) throw new Problem("Choose the day.");
  if (!run("UPDATE pay_months SET state = 'paid', paid_on = ? WHERE month = ? AND state = 'approved'", day, month).changes) throw new Problem("Approve this month first.");
  log(user.name, `Marked the payroll of ${month} as paid`);
  const ids = new Set(all<{ user_id: number }>("SELECT user_id FROM pay_slips WHERE month = ? AND final IS NOT NULL", month).map((r) => r.user_id));
  return getMembers().filter((m) => m.active && ids.has(m.id)).map(({ name, email }) => ({ name, email }));
}

/** The last working day of the month, or a day of the next month */
export function payday(ym: string) {
  const { payday: day } = getSetting("pay");
  if (!day) return openDays(ym).at(-1) ?? lastDay(ym);
  const next = new Date(Date.parse(`${lastDay(ym)}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 8);
  return `${next}${String(day).padStart(2, "0")}`;
}

export type PastMonth = { month: string; state: State; people: number; net: number; cost: number };
export const pastMonths = () => all<{ month: string }>("SELECT month FROM pay_months ORDER BY month DESC LIMIT 60").map(({ month }): PastMonth => { const p = getPayMonth(month); return { month, state: p.state, people: p.rows.length, net: p.total.net, cost: p.total.cost }; });

// ----- Payslips -----

/** Everyone reads their own once it is paid. People who see salaries can read all approved ones. */
export function getPayslip(user: User, id: number, ym: string) {
  const month = goodMonth(ym);
  const known = one<MonthRow>("SELECT * FROM pay_months WHERE month = ?", month);
  const row = one<{ final: string | null }>("SELECT final FROM pay_slips WHERE user_id = ? AND month = ?", id, month);
  if (month !== ym || !known || !row?.final) return null;
  if (!(user.id === id && known.state === "paid") && payAccess(user) !== "yes") return null;
  return { slip: JSON.parse(row.final) as Slip, month, paidOn: known.paid_on };
}
export const myPayslips = (user: User) => all<{ month: string; final: string; paid_on: string }>("SELECT s.month, s.final, p.paid_on FROM pay_slips s JOIN pay_months p ON p.month = s.month WHERE s.user_id = ? AND s.final IS NOT NULL AND p.state = 'paid' ORDER BY s.month DESC", user.id).map((r) => ({ month: r.month, paidOn: r.paid_on, net: (JSON.parse(r.final) as Slip).net }));

export function payrollCsv(ym: string) {
  const cell = (value: unknown) => {
    const plain = String(value ?? "");
    // Digits only, kept as text so Excel does not drop zeros or shorten the number
    if (/^="\d+"$/.test(plain)) return `"${plain.replace(/"/g, '""')}"`;
    return `"${(/^[=+\-@\t\r]/.test(plain) ? `'${plain}` : plain).replace(/"/g, '""')}"`;
  };
  const rs = (amount: number) => (amount / 100).toFixed(2);
  const { rows, state } = getPayMonth(ym);
  const lines = rows.filter((r) => r.slip).map(({ slip: s }) => { const [ssf, tax, advance, unpaid] = s!.deductions; const other = s!.deductions.slice(4).reduce((t, x) => t + x.amount, 0); return [s!.details.number, s!.name, s!.details.pan, s!.details.ssf, s!.details.bank, /^\d+$/.test(s!.details.account) ? `="${s!.details.account}"` : s!.details.account, s!.days.working, s!.days.worked, s!.days.unpaid, rs(s!.earnings[0].amount), rs(s!.earned), rs(unpaid.amount), rs(ssf.amount), rs(tax.amount), rs(advance.amount), rs(other), rs(s!.net), rs(s!.companySsf)]; });
  return `\ufeff${[["No", "Name", "PAN", "SSF no", "Bank", "Account", "Working days", "Worked", "Unpaid days", "Basic", "Earned", "Unpaid", "SSF employee", "Tax", "Advance", "Other", "To pay", "SSF company"], ...lines, [state === "draft" ? "Draft, not approved" : ""]].map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`;
}

const ones = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const tens = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
function words(n: number): string {
  if (n < 20) return ones[n];
  if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? `-${ones[n % 10]}` : "");
  for (const [size, name] of [[1e7, "crore"], [1e5, "lakh"], [1e3, "thousand"], [100, "hundred"]] as const)
    if (n >= size) { const rest = n % size; return `${words(Math.floor(n / size))} ${name}${rest ? `${rest < 100 ? " and" : ""} ${words(rest)}` : ""}`; }
  return "";
}
/** 37765.50 rupees: "Thirty-seven thousand seven hundred and sixty-five rupees and fifty paisa only." */
export function inWords(amount: number) {
  const rupees = Math.floor(amount / 100), rest = amount % 100;
  const line = `${rupees ? words(rupees) : "zero"} ${rupees === 1 ? "rupee" : "rupees"}${rest ? ` and ${words(rest)} paisa` : ""} only.`;
  return line[0].toUpperCase() + line.slice(1);
}
