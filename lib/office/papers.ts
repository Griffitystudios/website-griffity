import "server-only";
import { levelOf, type User } from "@/lib/admin/auth";
import { cash, clock, money, monthName } from "@/components/office/time";
import { portalInvoice, portalProject } from "@/lib/portal/data";
import { activeBanks, invoiceBank, type Bank } from "./banks";
import { all } from "./db";
import { foreignWords } from "./currencies";
import { getLetter } from "./letters";
import { duesOf, getInvoice, getReceipt, openInvoices, listBills, listInvoices, partsOf, VAT_RATE, type Payment } from "./money";
import { getQuote } from "./quotes";
import { getPayMonth, getPayslip, inWords, payAccess, type Slip } from "./payroll";
import type { Block, Document } from "./pdf";
import { percent, priorities, states } from "./project-words";
import { getHistory, getProject, listMilestones, listProjects, projectTasks } from "./projects";
import { listReferences, today } from "./references";
import { lettersByKind, moneyByMonth, outstanding, payrollByMonth, projectsByStatus } from "./reports";
import { getSetting } from "./settings";
import { proofOf } from "./sign";
import { goodMonth, listLeaves, myMonth, powers, teamMonth, type MonthOf } from "./team";
import { getClient } from "./work";

// What goes on each paper. Every one asks the same functions as the screens, so nobody gets a file with more than they can see.

type Made = { document: Document; name: string } | null;
const date = (day: string) => (day ? new Date(`${day.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "–");
const hours = (minutes: number) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
const right = (name: string, width: number) => ({ name, width, side: "right" as const });
const col = (name: string, width: number) => ({ name, width });
const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const stateName = (key: string) => states.find(([s]) => s === key)?.[1] ?? key;

// ----- Invoices, quotations and receipts -----

const signer = (by: string) => getSetting("pay").signer || by;
type LineData = { description: string; detail?: string; qty: number; rate: number; amount: number };
type ClientData = { client: string; contact: string; address: string; pan: string };
const who = (c: ClientData) => ({ name: c.client, lines: [c.contact, c.address, c.pan && `PAN ${c.pan}`].filter(Boolean) });
const spoken = (amount: number, currency: string) => (currency === "NPR" ? inWords(amount) : foreignWords(amount, currency));
const items = (lines: LineData[], currency: string) => lines.map((l) => ({ name: l.description, detail: l.detail ?? "", qty: String(l.qty), rate: money(l.rate, currency), amount: money(l.amount, currency) }));
const sums = (i: { subtotal: number; discount: number; vat: number; vatOn: boolean; currency: string; off: string }): [string, string][] => {
  const m = (value: number) => money(value, i.currency);
  return [["Subtotal", m(i.subtotal)], ...(i.discount ? [[`Discount${i.off && ` ${i.off}%`}`, `− ${m(i.discount)}`] as [string, string]] : []), ...(i.vatOn ? [["Taxable amount", m(i.subtotal - i.discount)], [`VAT ${Math.round(VAT_RATE * 100)}%`, m(i.vat)]] as [string, string][] : [])];
};

type InvoiceData = ClientData & { id: number; /** Shows how it looks with this signature */ as?: User; number: string; date: string; due: string; vatOn: boolean; lines: LineData[]; subtotal: number; discount: number; vat: number; total: number; paid: number; by: string; bank: Bank | null; currency: string; off: string; cancelled?: string | null; /** Older invoices that are asked for again */ dues: { number: string; balance: number }[] };
function invoicePaper(i: InvoiceData): Made {
  const Rs = (value: number) => cash(value, i.currency);
  const title = i.vatOn ? "Tax Invoice" : "Invoice";
  const left = i.total - i.paid;
  // Once this one is paid, the old ones stay with their own papers
  const dues = left > 0 && !i.cancelled ? i.dues : [];
  const all = left + dues.reduce((t, d) => t + d.balance, 0);
  return { name: `${title} ${i.number}`, document: {
    kind: "bill", mail: getSetting("mail").invoices, title, amount: dues.length ? ["Total to pay", Rs(all)] : i.paid && left ? ["Still to pay", Rs(left)] : i.paid ? ["Paid in full", Rs(i.total)] : ["Total to pay", Rs(i.total)], stamp: i.cancelled ? `Cancelled: ${i.cancelled}` : undefined,
    facts: { who: "Billed to", ...who(i), rest: [["Invoice no", i.number], ["Date", date(i.date)], ...(i.due ? [["Pay before", date(i.due)] as [string, string]] : [])] },
    items: items(i.lines, i.currency), words: spoken(i.total, i.currency), sums: sums(i), total: Rs(i.total), after: i.paid ? [["Paid so far", money(i.paid, i.currency)], ["Still to pay", Rs(left)]] : undefined,
    dues: dues.length ? { rows: dues.map((d) => [`Past due, ${d.number}`, money(d.balance, i.currency)]), total: Rs(all) } : undefined,
    bank: i.bank ? ([["Name", i.bank.holder], ["Account", i.bank.account], ["Bank", [i.bank.bank, i.bank.branch].filter(Boolean).join(", ")], ["Location", i.bank.place], ["SWIFT", [i.bank.swift, i.bank.swiftLong].filter(Boolean).join(" or ")]] as [string, string][]).filter(([, v]) => v) : [], proof: proofOf(i.id, i.as),
  } };
}
function quotePaper(user: User, id: number): Made {
  const f = getQuote(user, id);
  if (!f) return null;
  const q = f.quote;
  return { name: `Quotation ${q.number}`, document: { kind: "bill", mail: getSetting("mail").invoices, title: "Quotation", amount: ["Total", cash(q.total, q.currency)], stamp: q.cancelled ? `Cancelled: ${q.cancelled}` : undefined,
    facts: { who: "Prepared for", ...who({ ...f.client, client: q.client }), rest: [["Quotation no", q.number], ["Date", date(q.date)], ...(q.until ? [["Valid until", date(q.until)] as [string, string]] : [])] },
    items: items(q.lines, q.currency), words: spoken(q.total, q.currency), sums: sums(q), total: cash(q.total, q.currency), plan: q.plan.map((p) => [`${p.share}%`, p.when]), notes: [...q.notes.split("\n").filter(Boolean), q.vatOn ? "VAT is included." : "VAT is not charged."], accept: true, proof: proofOf(q.id) } };
}
function receiptPaper(user: User, id: number): Made {
  const f = getReceipt(user, id);
  if (!f) return null;
  const { payment: p, invoice: i } = f;
  const Rs = (value: number) => cash(value, i.currency);
  const parts = partsOf(p);
  const received = p.amount - parts.reduce((t, [, v]) => t + v, 0);
  return { name: `Receipt ${p.receipt}`, document: { kind: "receipt", mail: getSetting("mail").invoices, title: "Receipt", amount: ["Amount received", Rs(received)],
    facts: { who: "Received from", ...who({ ...f.client, client: i.client, contact: "", pan: "" }), rest: [["Receipt no", p.receipt!], ["Date", date(p.paidOn)], ["Paid by", p.method, p.note]] },
    about: f.covers.length > 1 ? [["For", `${f.covers.length} invoices`], ["Paid now", Rs(p.amount)], ["Still to pay", Rs(f.left)]] : [["For invoice", i.number], ["Invoice total", Rs(i.total)], ["Paid so far", Rs(f.covers[0].paidUntil)], ["Still to pay", Rs(f.left)]],
    list: f.covers.length > 1 ? f.covers.map((c) => [c.number, money(c.total, i.currency), money(c.now, i.currency), money(c.left, i.currency)]) : undefined, parts: parts.length ? [["Received", Rs(received)], ...parts.map(([k, v]): [string, string] => [k, Rs(v)]), ["Together", Rs(p.amount)]] : [], words: spoken(received, i.currency), proof: proofOf(p.receiptId!) } };
}

// ----- What a client owes -----

type Movement = { day: string; what: string; more: string; charge: number; paid: number; currency: string };
function statementPaper(client: { id: number; name: string; contact?: string; address?: string; pan?: string }): Made {
  const list: Movement[] = [
    ...all<{ number: string; date: string; total: number; currency: string }>("SELECT r.number, r.date, i.total, i.currency FROM invoices i JOIN reference_numbers r ON r.id = i.reference_id WHERE i.client_id = ? AND r.cancelled IS NULL", client.id).map((i) => ({ day: i.date, what: "Invoice", more: i.number, charge: i.total, paid: 0, currency: i.currency })),
    ...all<{ number: string; paid_on: string; method: string; currency: string } & Pick<Payment, "amount" | "tds" | "fee" | "other" | "otherName">>("SELECT r.number, p.paid_on, p.amount, p.method, p.tds, p.fee, p.other, p.other_name AS otherName, i.currency FROM payments p JOIN invoices i ON i.reference_id = p.invoice_ref JOIN reference_numbers r ON r.id = i.reference_id WHERE i.client_id = ? AND p.direction = 'in' AND r.cancelled IS NULL", client.id).flatMap((p) => {
      const parts = partsOf(p);
      const received = p.amount - parts.reduce((t, [, v]) => t + v, 0);
      return [...(received ? [[`Payment${p.method && `, ${p.method.toLowerCase()}`}`, received] as [string, number]] : []), ...parts].map(([what, paid]) => ({ day: p.paid_on, what, more: p.number, charge: 0, paid, currency: p.currency }));
    }),
  ].sort((a, b) => a.day.localeCompare(b.day) || b.charge - a.charge);
  // Every currency has its own table, because they cannot be added up
  const kinds = [...new Set(list.map((m) => m.currency))].sort((a, b) => Number(b === "NPR") - Number(a === "NPR") || a.localeCompare(b));
  const due: string[] = [];
  const tables = (kinds.length ? kinds : ["NPR"]).flatMap((currency): Block[] => {
    const own = list.filter((m) => m.currency === currency);
    const m = (value: number) => money(value, currency);
    let balance = 0;
    const rows = own.map((x) => { balance += x.charge - x.paid; return [date(x.day), x.what, x.more, x.charge ? m(x.charge) : "", x.paid ? m(x.paid) : "", m(balance)]; });
    const sum = (key: "charge" | "paid") => own.reduce((t, x) => t + x[key], 0);
    due.push(cash(balance, currency));
    return [...(kinds.length > 1 || currency !== "NPR" ? [{ kind: "heading", text: `In ${currency}` } as Block] : []), { kind: "table", columns: [col("Date", 1.5), col("What", 2.2), col("Invoice", 2.6), right("Invoiced", 1.6), right("Paid", 1.6), right("Balance", 1.7)], rows, total: ["Total", "", "", m(sum("charge")), m(sum("paid")), m(balance)], empty: "No invoices yet." }];
  });
  return { name: `Statement ${client.name}`, document: { kind: "sheet", mail: getSetting("mail").invoices, title: "Statement", about: `All invoices and payments until ${date(today())}`, amount: ["Balance due", due.join(" + ")], blocks: [
    { kind: "facts", items: [["Client", client.name], ["Contact", client.contact ?? ""], ["Address", client.address ?? ""], ["PAN / VAT", client.pan ?? ""]] },
    ...tables,
  ] } };
}

// ----- Projects -----

type ProjectData = { name: string; client: string; about: string; status: string; start: string; due: string; tasks: number; done: number; lead?: string; people?: string; milestones: { title: string; due: string; done: boolean; answer: string }[]; list: { title: string; state: string; due: string; who?: string; priority?: number }[]; history: { text: string; by: string; at: number }[]; inside: boolean };
function projectPaper(p: ProjectData): Made {
  const answers: Record<string, string> = { asked: "Waiting for approval", approved: "Approved", changes: "Changes asked" };
  return { name: `${p.name} progress`, document: { kind: "sheet", title: p.name, about: `Project progress for ${p.client}`, amount: ["Done", `${percent(p.done, p.tasks)}%`], blocks: [
    { kind: "bar", share: p.tasks ? p.done / p.tasks : 0, text: p.tasks ? `${p.done} of ${p.tasks} tasks are done` : "No tasks yet" },
    { kind: "facts", items: [["Status", p.status], ["Start", p.start && date(p.start)], ["Due", p.due && date(p.due)], ["Project lead", p.lead ?? ""], ["Team", p.people ?? ""]] },
    ...(p.about ? [{ kind: "text", text: p.about } as Block] : []),
    ...(p.milestones.length ? [{ kind: "heading", text: "Milestones" } as Block, { kind: "table", columns: [col("Milestone", 4), col("Due", 1.5), col("State", 2)], rows: p.milestones.map((m) => [m.title, date(m.due), [m.done ? "Reached" : "Not yet", answers[m.answer]].filter(Boolean).join(", ")]) } as Block] : []),
    ...(p.list.length ? [{ kind: "heading", text: "Tasks" } as Block, { kind: "table", columns: p.inside ? [col("Task", 4), col("Who", 1.8), col("Due", 1.4), col("Priority", 1), col("State", 1.1)] : [col("Task", 5), col("Due", 1.5), col("State", 1.3)], rows: p.list.map((t) => (p.inside ? [t.title, t.who || "Nobody yet", date(t.due), priorities.find(([n]) => n === t.priority)?.[1] ?? "", stateName(t.state)] : [t.title, date(t.due), stateName(t.state)])) } as Block] : []),
    ...(p.history.length ? [{ kind: "heading", text: "Latest news" } as Block, { kind: "table", columns: [col("What", 5), col("Who", 1.6), col("Day", 1.4)], rows: p.history.map((h) => [h.text, h.by, date(new Date(h.at + 345 * 60_000).toISOString())]) } as Block] : []),
  ] } };
}

// ----- Attendance -----

const names: Record<string, string> = { present: "Worked", leave: "Leave", absent: "Absent", off: "Day off", holiday: "Holiday", none: "" };
function personPaper(m: MonthOf, ym: string): Made {
  const t = m.total;
  return { name: `Attendance ${m.name} ${ym}`, document: { kind: "sheet", title: "Attendance", about: `${m.name}${m.department && `, ${m.department}`}`, amount: ["Month", monthName(ym)], blocks: [
    { kind: "facts", items: [["Days worked", String(t.present)], ["From home", String(t.home)], ["Late", String(t.late)], ["Hours", hours(t.worked)], ["Leave", String(t.leave)], ["Absent", String(t.absent)], ["No check-out", String(t.open)]] },
    { kind: "table", columns: [col("Day", 1.7), col("", 1.1), right("In", 1.1), right("Out", 1.1), right("Hours", 0.8), col("Note", 3.6)], rows: m.days.filter((d) => d.state !== "none" && (d.state !== "off" || d.came)).map((d) => [`${new Date(`${d.day}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" })} ${date(d.day).slice(0, -5)}`, names[d.state], d.came ? clock(d.came) : "", d.went ? clock(d.went) : "", d.worked ? hours(d.worked) : "", [d.home && "From home", d.late && "Late", d.note, d.did, d.changed && `Corrected by ${d.changed}`].filter(Boolean).join(". ")]), empty: "Nothing this month." },
  ] } };
}

// ----- Every paper of the office -----

export function officePaper(user: User, what: string, q: URLSearchParams): Made {
  const id = Number(q.get("id"));
  const ym = goodMonth(q.get("m") ?? undefined);
  const year = /^20\d\d$/.test(q.get("year") ?? "") ? q.get("year")! : today().slice(0, 4);
  const ranks = (key: Parameters<typeof levelOf>[1]) => levelOf(user, key);

  if (what === "invoice" && ranks("money")) {
    const f = getInvoice(user, id);
    return f && invoicePaper({ ...f.invoice, contact: f.client.contact, address: f.client.address, pan: f.client.pan, dues: q.has("dues") ? openInvoices(user, f.invoice.clientId).filter((o) => o.id < id && o.currency === f.invoice.currency && q.get("dues")!.split(",").includes(String(o.id))) : f.dues, bank: activeBanks().find((b) => b.id === Number(q.get("bank"))) ?? f.bank, lines: f.lines, as: q.has("sign") ? user : undefined });
  }
  if (what === "quotation" && ranks("money")) return quotePaper(user, id);
  if (what === "receipt" && ranks("money")) return receiptPaper(user, id);
  if (what === "invoices" && ranks("money")) {
    const list = listInvoices(user).filter((i) => i.date.startsWith(year));
    const live = list.filter((i) => i.cancelled === null);
    const sum = (key: "total" | "paid") => live.reduce((t, i) => t + Math.round(i[key] * i.fx), 0);
    const own = (i: (typeof list)[number], value: number) => (i.currency === "NPR" ? money(value) : cash(value, i.currency));
    return { name: `Invoices ${year}`, document: { kind: "sheet", title: `Invoices ${year}`, about: ranks("money") >= 2 ? "Whole company" : "Your department", wide: true, blocks: [{ kind: "table", columns: [col("Number", 2.6), col("Date", 1.3), col("Client", 3), col("Due", 1.3), right("Total", 1.5), right("Paid", 1.5), right("Balance", 1.5)], rows: list.map((i) => [i.number, date(i.date), i.client, i.cancelled !== null ? "Cancelled" : date(i.due), own(i, i.total), i.cancelled !== null ? "" : own(i, i.paid), i.cancelled !== null ? "" : own(i, i.total - i.paid)]), total: [live.some((i) => i.currency !== "NPR") ? "Total in rupees" : "Total without cancelled", "", "", "", money(sum("total")), money(sum("paid")), money(sum("total") - sum("paid"))], empty: `No invoices in ${year}.` }] } };
  }
  if (what === "bills" && ranks("money")) {
    const list = listBills(user).filter((b) => b.date.startsWith(year));
    const sum = (key: "amount" | "paid" | "vat") => list.reduce((t, b) => t + b[key], 0);
    return { name: `Bills ${year}`, document: { kind: "sheet", title: `Bills ${year}`, about: ranks("money") >= 2 ? "Whole company" : "Your department", wide: true, blocks: [{ kind: "table", columns: [col("Date", 1.3), col("Vendor", 2.2), col("Bill no", 1.3), col("For", 3), right("Amount", 1.5), right("VAT inside", 1.3), right("Paid", 1.5), right("Balance", 1.5)], rows: list.map((b) => [date(b.date), b.vendor, b.billNo, b.description, money(b.amount), b.vat ? money(b.vat) : "", money(b.paid), money(b.amount - b.paid)]), total: ["Total", "", "", "", money(sum("amount")), money(sum("vat")), money(sum("paid")), money(sum("amount") - sum("paid"))], empty: `No bills in ${year}.` }] } };
  }
  if (what === "statement" && ranks("money") && ranks("work")) {
    const c = getClient(user, id);
    // Someone with only their own department's money sees only its clients
    return c && (ranks("money") >= 2 || c.departmentId === user.department) ? statementPaper(c) : null;
  }
  if (what === "project") {
    const p = getProject(user, id);
    return p && projectPaper({ ...p, people: p.people.map((x) => x.name).join(", "), milestones: listMilestones(p.id), list: projectTasks(p.id).map((t) => ({ title: t.title, state: t.state, due: t.due, who: t.assignee, priority: t.priority })), history: getHistory(p.id, false, 15), inside: true });
  }
  if (what === "projects") {
    const list = listProjects(user);
    return { name: "Projects", document: { kind: "sheet", title: "Projects", about: `${list.length} projects on ${date(today())}`, wide: true, blocks: [{ kind: "table", columns: [col("Project", 3), col("Client", 2.2), col("Lead", 1.8), col("Status", 1.5), col("Due", 1.3), right("Tasks", 1), right("Done", 0.8), right("Late", 0.7)], rows: list.map((p) => [p.name, p.client, p.lead || "–", p.status, `${date(p.due)}${p.isLate ? ", late" : ""}`, `${p.done} of ${p.tasks}`, `${percent(p.done, p.tasks)}%`, String(p.late || "")]), empty: "No projects yet." }] } };
  }
  if (what === "attendance" && ranks("team")) {
    const who = Number(q.get("who"));
    if (!who || who === user.id) { if (q.get("show") !== "team" || who) return personPaper(myMonth(user, ym), ym); }
    if (!powers(user).others) return null;
    const team = teamMonth(user, ym);
    if (who) { const m = team.find((x) => x.id === who); return m ? personPaper(m, ym) : null; }
    return { name: `Attendance ${ym}`, document: { kind: "sheet", title: "Attendance", about: "Everyone, one line for each person", amount: ["Month", monthName(ym)], wide: true, blocks: [{ kind: "table", columns: [col("Name", 2.6), col("Department", 2.2), right("Worked", 1), right("From home", 1), right("Late", 0.9), right("Leave", 0.9), right("Absent", 0.9), right("No check-out", 1), right("Hours", 1)], rows: team.map((m) => [m.name, m.department, ...[m.total.present, m.total.home, m.total.late, m.total.leave, m.total.absent, m.total.open].map((n) => String(n || "–")), hours(m.total.worked)]) }] } };
  }
  if (what === "leave" && ranks("team")) {
    const { mine, others } = listLeaves(user);
    const team = q.get("show") === "team" && powers(user).others;
    const list = (team ? others : mine).filter((l) => l.first.startsWith(year)).sort((a, b) => a.first.localeCompare(b.first));
    const words: Record<string, string> = { waiting: "Waiting", approved: "Approved", declined: "Not approved" };
    return { name: `Leave ${year}`, document: { kind: "sheet", title: `Leave ${year}`, about: team ? "Everyone" : user.name, wide: team, blocks: [{ kind: "table", columns: [...(team ? [col("Name", 2)] : []), col("Kind", 1.6), col("From", 1.3), col("To", 1.3), right("Days", 0.7), col("State", 1.2), col("Reason", 3), col("Answered by", 1.6)], rows: list.map((l) => [...(team ? [l.name] : []), l.kind, date(l.first), date(l.last), String(l.days), words[l.state] ?? l.state[0].toUpperCase() + l.state.slice(1), l.reason, l.by ?? ""]), empty: `No leave in ${year}.` }] } };
  }
  if (what === "payroll" && payAccess(user) === "yes") {
    const p = getPayMonth(ym);
    const cut = (s: { deductions: { amount: number }[] }, i: number) => money(s.deductions[i]?.amount ?? 0);
    const rows = p.rows.filter((r) => r.slip).map(({ slip: s }) => [s!.details.number, s!.name, String(s!.days.worked), String(s!.days.unpaid || "–"), money(s!.earned), cut(s!, 3), cut(s!, 0), cut(s!, 1), cut(s!, 2), money(s!.deductions.slice(4).reduce((t, x) => t + x.amount, 0)), money(s!.net), money(s!.companySsf)]);
    const sum = (of: (s: Slip) => number) => money(p.rows.reduce((t, r) => t + (r.slip ? of(r.slip) : 0), 0));
    return { name: `Payroll ${ym}`, document: { kind: "sheet", title: "Payroll", about: `${monthName(ym)}. ` + (p.state === "draft" ? "Draft, not approved yet" : p.state === "paid" ? `Paid on ${date(p.paidOn ?? "")}` : "Approved, not paid yet"), amount: ["To pay", `Rs ${money(p.total.net)}`], wide: true, blocks: [{ kind: "table", columns: [col("No", 0.8), col("Name", 2.2), right("Worked", 0.8), right("Unpaid days", 0.8), right("Earned", 1.4), right("Unpaid", 1.2), right("SSF employee", 1.2), right("Tax", 1.1), right("Advance", 1.2), right("Other", 1), right("To pay", 1.5), right("SSF company", 1.2)], rows, total: ["", "Total", "", "", money(p.total.earned), sum((s) => s.deductions[3]?.amount ?? 0), sum((s) => s.deductions[0]?.amount ?? 0), sum((s) => s.deductions[1]?.amount ?? 0), sum((s) => s.deductions[2]?.amount ?? 0), sum((s) => s.deductions.slice(4).reduce((t, x) => t + x.amount, 0)), money(p.total.net), sum((s) => s.companySsf)], empty: "Nobody has a salary yet." }], note: "Private. Do not share this file." } };
  }
  if (what === "payslip") {
    const month = goodMonth(q.get("m") ?? undefined);
    const f = getPayslip(user, id, month);
    if (!f) return null;
    const s = f.slip;
    const show = (rows: { name: string; amount: number }[], always: number) => rows.filter((r, i) => r.amount || i < always).map((r): [string, string] => [r.name, money(r.amount)]);
    return { name: `Payslip ${s.name} ${month}`, document: { kind: "payslip", title: "Payslip", amount: ["Take-home pay", `Rs ${money(s.net)}`],
      facts: { who: "Employee", name: s.name, lines: [[s.position, s.department].filter(Boolean).join(", ")], rest: [["Month", monthName(month)], ["Paid on", f.paidOn ? date(f.paidOn) : "Not paid yet"], ["Employee no", s.details.number]] },
      numbers: [["PAN", s.details.pan], ["SSF no", s.details.ssf], ["Bank account", s.details.account && `•••• ${s.details.account.slice(-4)}`], ["Working days", String(s.days.working)], ["Worked", String(s.days.worked)], ["Paid leave", String(s.days.paidLeave)]],
      earnings: show(s.earnings, 1), deductions: show(s.deductions, 2), earned: money(s.earned), taken: money(s.taken), net: `Rs ${money(s.net)}`, words: inWords(s.net),
      extra: s.companySsf > 0 ? `Griffity Studios also ${f.paidOn ? "paid" : "pays"} Rs ${money(s.companySsf)} into your SSF account this month. This is not taken from your salary.` : undefined, signer: getSetting("pay").signer } };
  }
  if (what === "letter" && ranks("letters")) {
    const f = getLetter(user, id);
    return f && { name: `${f.title} ${f.letter.number}`, document: { kind: "sheet", title: f.title, stamp: f.letter.cancelled !== null ? `Cancelled: ${f.letter.cancelled}` : undefined, about: f.letter.department, amount: ["Reference", f.letter.number], blocks: [...f.paragraphs.map((text): Block => ({ kind: "text", text })), { kind: "signatures", people: [[f.signer, `For ${f.paper.name}`], [f.letter.recipient, "Received by"]] }] } };
  }
  if (what === "references" && ranks("references")) {
    const list = listReferences(user).filter((r) => r.date.startsWith(year));
    return { name: `Reference numbers ${year}`, document: { kind: "sheet", title: `Reference numbers ${year}`, wide: true, blocks: [{ kind: "table", columns: [col("Number", 2.6), col("Date", 1.3), col("For", 3.4), col("To", 2.4), col("Made by", 1.8), col("", 1.4)], rows: list.map((r) => [r.number, date(r.date), r.title, r.recipient, r.by, r.cancelled !== null ? "Cancelled" : ""]), empty: `No numbers in ${year}.` }] } };
  }
  if (what === "reports") {
    const blocks: Block[] = [];
    const m = moneyByMonth(user, year);
    if (m) {
      blocks.push({ kind: "heading", text: `Money in ${year}` }, { kind: "table", columns: [col("Month", 2), right("Invoiced", 2), right("Received", 2), right("Bills", 2), right("Paid out", 2)], rows: m.months.filter((x) => x.invoiced || x.received || x.billed || x.paid).map((x) => [months[Number(x.month) - 1], money(x.invoiced), money(x.received), money(x.billed), money(x.paid)]), total: ["Total", money(m.totals.invoiced), money(m.totals.received), money(m.totals.billed), money(m.totals.paid)], empty: `Nothing recorded in ${year}.` });
      const late = outstanding(user);
      blocks.push({ kind: "heading", text: "Still to be paid by clients" }, { kind: "table", columns: [col("Invoice", 2.6), col("Client", 3), col("Due", 1.5), right("Balance", 2.6)], rows: late.map((r) => [r.number, r.client, date(r.due), r.currency === "NPR" ? money(r.balance) : `${cash(r.own, r.currency)} (Rs ${money(r.balance)})`]), total: ["Total", "", "", money(late.reduce((t, r) => t + r.balance, 0))], empty: "Nothing is owed right now." });
    }
    const p = projectsByStatus(user);
    if (p) blocks.push({ kind: "heading", text: "Projects by status" }, { kind: "table", columns: [col("Status", 4), right("Projects", 1)], rows: p.map((x) => [x.status, String(x.count)]), empty: "No projects yet." });
    const l = lettersByKind(user, year);
    if (l) blocks.push({ kind: "heading", text: `Letters and contracts in ${year}` }, { kind: "table", columns: [col("Kind", 4), right("Made", 1)], rows: l.map((x) => [x.name, String(x.count)]), empty: `None in ${year}.` });
    const pay = payrollByMonth(user, year);
    if (pay) blocks.push({ kind: "heading", text: `Payroll in ${year}` }, { kind: "table", columns: [col("Month", 3), right("People", 1), right("Net pay", 2), right("Total cost", 2)], rows: pay.map((x) => [months[Number(x.month) - 1], String(x.people), money(x.net), money(x.cost)]), empty: `No paid months in ${year}.` });
    return blocks.length ? { name: `Report ${year}`, document: { kind: "sheet", title: `Report ${year}`, about: ranks("money") >= 2 || ranks("work") >= 2 ? "Whole company" : "Your department", blocks } } : null;
  }
  return null;
}

/** The papers that go out by email. The caller has checked the person already. */
export const invoiceFor = (user: User, id: number) => officePaper(user, "invoice", new URLSearchParams({ id: String(id) }));
export const receiptFor = (user: User, id: number) => receiptPaper(user, id);

// ----- What a client can take along -----

export function portalPaper(client: { clientId: number; clientName: string }, what: string, id: number): Made {
  if (what === "invoice") { const i = portalInvoice(client.clientId, id); return i && invoicePaper({ ...i, vatOn: i.vatOn === 1, bank: invoiceBank(i.bank), dues: duesOf(i.id) }); }
  if (what === "statement") return statementPaper({ id: client.clientId, name: client.clientName });
  if (what === "project") {
    const f = portalProject(client.clientId, id);
    return f && projectPaper({ ...f.project, client: client.clientName, milestones: f.milestones, list: f.tasks, history: f.history.slice(0, 15), inside: false });
  }
  return null;
}
