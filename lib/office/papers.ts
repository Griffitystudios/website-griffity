import "server-only";
import { levelOf, type User } from "@/lib/admin/auth";
import { clock, money, monthName } from "@/components/office/time";
import { portalInvoice, portalProject } from "@/lib/portal/data";
import { all } from "./db";
import { getLetter } from "./letters";
import { getInvoice, listBills, listInvoices, VAT_RATE } from "./money";
import { getPayMonth, getPayslip, inWords, payAccess, type Slip } from "./payroll";
import type { Block, Document } from "./pdf";
import { percent, priorities, states } from "./project-words";
import { getHistory, getProject, listMilestones, listProjects, projectTasks } from "./projects";
import { listReferences, today } from "./references";
import { lettersByKind, moneyByMonth, outstanding, payrollByMonth, projectsByStatus } from "./reports";
import { getSetting } from "./settings";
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

// ----- Invoices and what a client owes -----

type InvoiceData = { number: string; date: string; due: string; client: string; contact: string; address: string; pan: string; vatOn: boolean; lines: { description: string; qty: number; rate: number; amount: number }[]; subtotal: number; vat: number; total: number; paid: number; cancelled?: string | null };
function invoicePaper(i: InvoiceData): Made {
  const paper = getSetting("paper");
  const title = i.vatOn ? "Tax invoice" : "Invoice";
  return { name: `${title} ${i.number}`, document: {
    title: i.cancelled ? `${title}, cancelled` : title, about: i.cancelled ? `Cancelled: ${i.cancelled}` : undefined, side: [["Invoice no", i.number], ["Date", date(i.date)], ...(i.due ? [["Due", date(i.due)] as [string, string]] : [])],
    blocks: [
      { kind: "facts", items: [["Bill to", i.client], ["Contact", i.contact], ["Address", i.address], ["PAN / VAT", i.pan]] },
      { kind: "table", columns: [col("Description", 5), right("Qty", 1), right("Rate", 1.7), right("Amount", 1.9)], rows: i.lines.map((l) => [l.description, String(l.qty), money(l.rate), money(l.amount)]) },
      { kind: "sums", rows: [["Subtotal", money(i.subtotal)], ...(i.vatOn ? [[`VAT ${Math.round(VAT_RATE * 100)}%`, money(i.vat)] as [string, string]] : []), ["Total", `Rs ${money(i.total)}`, "bold"], ...(i.paid ? [["Paid so far", money(i.paid), "soft"] as [string, string, "soft"], ["Balance due", `Rs ${money(i.total - i.paid)}`] as [string, string]] : [])] },
      { kind: "text", text: `In words: ${inWords(i.total)}`, soft: true },
      ...(paper.bank || paper.account ? [{ kind: "text", soft: true, text: `Please pay by bank transfer to ${[paper.bank, paper.account && `account ${paper.account}`, paper.accountName && `in the name of ${paper.accountName}`].filter(Boolean).join(", ")}.` } as Block] : []),
    ] } };
}
type Movement = { day: string; what: string; more: string; charge: number; paid: number };
function statementPaper(client: { id: number; name: string; contact?: string; address?: string; pan?: string }): Made {
  const list: Movement[] = [
    ...all<{ number: string; date: string; total: number }>("SELECT r.number, r.date, i.total FROM invoices i JOIN reference_numbers r ON r.id = i.reference_id WHERE i.client_id = ? AND r.cancelled IS NULL", client.id).map((i) => ({ day: i.date, what: "Invoice", more: i.number, charge: i.total, paid: 0 })),
    ...all<{ number: string; paid_on: string; amount: number; method: string }>("SELECT r.number, p.paid_on, p.amount, p.method FROM payments p JOIN invoices i ON i.reference_id = p.invoice_ref JOIN reference_numbers r ON r.id = i.reference_id WHERE i.client_id = ? AND p.direction = 'in' AND r.cancelled IS NULL", client.id).map((p) => ({ day: p.paid_on, what: `Payment${p.method && `, ${p.method.toLowerCase()}`}`, more: p.number, charge: 0, paid: p.amount })),
  ].sort((a, b) => a.day.localeCompare(b.day) || b.charge - a.charge);
  let balance = 0;
  const rows = list.map((m) => { balance += m.charge - m.paid; return [date(m.day), m.what, m.more, m.charge ? money(m.charge) : "", m.paid ? money(m.paid) : "", money(balance)]; });
  const sum = (key: "charge" | "paid") => list.reduce((t, m) => t + m[key], 0);
  return { name: `Statement ${client.name}`, document: { title: "Statement", about: `All invoices and payments until ${date(today())}`, side: [["Balance due", `Rs ${money(balance)}`]], blocks: [
    { kind: "facts", items: [["Client", client.name], ["Contact", client.contact ?? ""], ["Address", client.address ?? ""], ["PAN / VAT", client.pan ?? ""]] },
    { kind: "table", columns: [col("Date", 1.5), col("What", 2.2), col("Invoice", 2.6), right("Invoiced", 1.6), right("Paid", 1.6), right("Balance", 1.7)], rows, total: ["Total", "", "", money(sum("charge")), money(sum("paid")), money(balance)], empty: "No invoices yet." },
  ] } };
}

// ----- Projects -----

type ProjectData = { name: string; client: string; about: string; status: string; start: string; due: string; tasks: number; done: number; lead?: string; people?: string; milestones: { title: string; due: string; done: boolean; answer: string }[]; list: { title: string; state: string; due: string; who?: string; priority?: number }[]; history: { text: string; by: string; at: number }[]; inside: boolean };
function projectPaper(p: ProjectData): Made {
  const answers: Record<string, string> = { asked: "Waiting for approval", approved: "Approved", changes: "Changes asked" };
  return { name: `${p.name} progress`, document: { title: p.name, about: `Project progress for ${p.client}`, side: [["Done", `${percent(p.done, p.tasks)}%`], ["Status", p.status]], blocks: [
    { kind: "bar", share: p.tasks ? p.done / p.tasks : 0, text: p.tasks ? `${p.done} of ${p.tasks} tasks are done` : "No tasks yet" },
    { kind: "facts", items: [["Start", p.start && date(p.start)], ["Due", p.due && date(p.due)], ["Project lead", p.lead ?? ""], ["Team", p.people ?? ""]] },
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
  return { name: `Attendance ${m.name} ${ym}`, document: { title: "Attendance", about: `${m.name}${m.department && `, ${m.department}`}`, side: [["Month", monthName(ym)]], blocks: [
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
    return f && invoicePaper({ ...f.invoice, contact: f.client.contact, address: f.client.address, pan: f.client.pan, lines: f.lines });
  }
  if (what === "invoices" && ranks("money")) {
    const list = listInvoices(user).filter((i) => i.date.startsWith(year));
    const live = list.filter((i) => i.cancelled === null);
    const sum = (key: "total" | "paid") => live.reduce((t, i) => t + i[key], 0);
    return { name: `Invoices ${year}`, document: { title: `Invoices ${year}`, about: ranks("money") >= 2 ? "Whole company" : "Your department", wide: true, blocks: [{ kind: "table", columns: [col("Number", 2.6), col("Date", 1.3), col("Client", 3), col("Due", 1.3), right("Total", 1.5), right("Paid", 1.5), right("Balance", 1.5)], rows: list.map((i) => [i.number, date(i.date), i.client, i.cancelled !== null ? "Cancelled" : date(i.due), money(i.total), i.cancelled !== null ? "" : money(i.paid), i.cancelled !== null ? "" : money(i.total - i.paid)]), total: ["Total without cancelled", "", "", "", money(sum("total")), money(sum("paid")), money(sum("total") - sum("paid"))], empty: `No invoices in ${year}.` }] } };
  }
  if (what === "bills" && ranks("money")) {
    const list = listBills(user).filter((b) => b.date.startsWith(year));
    const sum = (key: "amount" | "paid" | "vat") => list.reduce((t, b) => t + b[key], 0);
    return { name: `Bills ${year}`, document: { title: `Bills ${year}`, about: ranks("money") >= 2 ? "Whole company" : "Your department", wide: true, blocks: [{ kind: "table", columns: [col("Date", 1.3), col("Vendor", 2.2), col("Bill no", 1.3), col("For", 3), right("Amount", 1.5), right("VAT inside", 1.3), right("Paid", 1.5), right("Balance", 1.5)], rows: list.map((b) => [date(b.date), b.vendor, b.billNo, b.description, money(b.amount), b.vat ? money(b.vat) : "", money(b.paid), money(b.amount - b.paid)]), total: ["Total", "", "", "", money(sum("amount")), money(sum("vat")), money(sum("paid")), money(sum("amount") - sum("paid"))], empty: `No bills in ${year}.` }] } };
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
    return { name: "Projects", document: { title: "Projects", about: `${list.length} projects on ${date(today())}`, wide: true, blocks: [{ kind: "table", columns: [col("Project", 3), col("Client", 2.2), col("Lead", 1.8), col("Status", 1.5), col("Due", 1.3), right("Tasks", 1), right("Done", 0.8), right("Late", 0.7)], rows: list.map((p) => [p.name, p.client, p.lead || "–", p.status, `${date(p.due)}${p.isLate ? ", late" : ""}`, `${p.done} of ${p.tasks}`, `${percent(p.done, p.tasks)}%`, String(p.late || "")]), empty: "No projects yet." }] } };
  }
  if (what === "attendance" && ranks("team")) {
    const who = Number(q.get("who"));
    if (!who || who === user.id) { if (q.get("show") !== "team" || who) return personPaper(myMonth(user, ym), ym); }
    if (!powers(user).others) return null;
    const team = teamMonth(user, ym);
    if (who) { const m = team.find((x) => x.id === who); return m ? personPaper(m, ym) : null; }
    return { name: `Attendance ${ym}`, document: { title: "Attendance", about: "Everyone, one line for each person", side: [["Month", monthName(ym)]], wide: true, blocks: [{ kind: "table", columns: [col("Name", 2.6), col("Department", 2.2), right("Worked", 1), right("From home", 1), right("Late", 0.9), right("Leave", 0.9), right("Absent", 0.9), right("No check-out", 1), right("Hours", 1)], rows: team.map((m) => [m.name, m.department, ...[m.total.present, m.total.home, m.total.late, m.total.leave, m.total.absent, m.total.open].map((n) => String(n || "–")), hours(m.total.worked)]) }] } };
  }
  if (what === "leave" && ranks("team")) {
    const { mine, others } = listLeaves(user);
    const team = q.get("show") === "team" && powers(user).others;
    const list = (team ? others : mine).filter((l) => l.first.startsWith(year)).sort((a, b) => a.first.localeCompare(b.first));
    const words: Record<string, string> = { waiting: "Waiting", approved: "Approved", declined: "Not approved" };
    return { name: `Leave ${year}`, document: { title: `Leave ${year}`, about: team ? "Everyone" : user.name, wide: team, blocks: [{ kind: "table", columns: [...(team ? [col("Name", 2)] : []), col("Kind", 1.6), col("From", 1.3), col("To", 1.3), right("Days", 0.7), col("State", 1.2), col("Reason", 3), col("Answered by", 1.6)], rows: list.map((l) => [...(team ? [l.name] : []), l.kind, date(l.first), date(l.last), String(l.days), words[l.state] ?? l.state[0].toUpperCase() + l.state.slice(1), l.reason, l.by ?? ""]), empty: `No leave in ${year}.` }] } };
  }
  if (what === "payroll" && payAccess(user) === "yes") {
    const p = getPayMonth(ym);
    const cut = (s: { deductions: { amount: number }[] }, i: number) => money(s.deductions[i]?.amount ?? 0);
    const rows = p.rows.filter((r) => r.slip).map(({ slip: s }) => [s!.details.number, s!.name, String(s!.days.worked), String(s!.days.unpaid || "–"), money(s!.earned), cut(s!, 3), cut(s!, 0), cut(s!, 1), cut(s!, 2), money(s!.deductions.slice(4).reduce((t, x) => t + x.amount, 0)), money(s!.net), money(s!.companySsf)]);
    const sum = (of: (s: Slip) => number) => money(p.rows.reduce((t, r) => t + (r.slip ? of(r.slip) : 0), 0));
    return { name: `Payroll ${ym}`, document: { title: "Payroll", about: p.state === "draft" ? "Draft, not approved yet" : p.state === "paid" ? `Paid on ${date(p.paidOn ?? "")}` : "Approved, not paid yet", side: [["Month", monthName(ym)], ["To pay", `Rs ${money(p.total.net)}`]], wide: true, blocks: [{ kind: "table", columns: [col("No", 0.8), col("Name", 2.2), right("Worked", 0.8), right("Unpaid days", 0.8), right("Earned", 1.4), right("Unpaid", 1.2), right("SSF employee", 1.2), right("Tax", 1.1), right("Advance", 1.2), right("Other", 1), right("To pay", 1.5), right("SSF company", 1.2)], rows, total: ["", "Total", "", "", money(p.total.earned), sum((s) => s.deductions[3]?.amount ?? 0), sum((s) => s.deductions[0]?.amount ?? 0), sum((s) => s.deductions[1]?.amount ?? 0), sum((s) => s.deductions[2]?.amount ?? 0), sum((s) => s.deductions.slice(4).reduce((t, x) => t + x.amount, 0)), money(p.total.net), sum((s) => s.companySsf)], empty: "Nobody has a salary yet." }], note: "Private. Do not share this file." } };
  }
  if (what === "payslip") {
    const month = goodMonth(q.get("m") ?? undefined);
    const f = getPayslip(user, id, month);
    if (!f) return null;
    const s = f.slip;
    const show = (rows: { name: string; amount: number }[], always: number) => rows.filter((r, i) => r.amount || i < always).map((r) => [r.name, money(r.amount)]);
    return { name: `Payslip ${s.name} ${month}`, document: { title: "Payslip", about: [s.name, s.position, s.department].filter(Boolean).join(", "), side: [["Month", monthName(month)], ["Take-home pay", `Rs ${money(s.net)}`]], blocks: [
      { kind: "facts", items: [["Employee no", s.details.number], ["Paid on", f.paidOn ? date(f.paidOn) : "Not paid yet"], ["PAN", s.details.pan], ["SSF no", s.details.ssf], ["Bank account", s.details.account && `•••• ${s.details.account.slice(-4)}`], ["Working days", String(s.days.working)], ["Worked", String(s.days.worked)], ["Paid leave", String(s.days.paidLeave)]] },
      { kind: "table", columns: [col("Earnings", 4), right("Rs", 1.5)], rows: show(s.earnings, 1), total: ["Total earned", money(s.earned)] },
      { kind: "table", columns: [col("Deductions", 4), right("Rs", 1.5)], rows: show(s.deductions, 2), total: ["Total taken off", money(s.taken)] },
      { kind: "sums", rows: [["Take-home pay", `Rs ${money(s.net)}`, "bold"]] },
      { kind: "text", text: inWords(s.net), soft: true },
      ...(s.companySsf > 0 ? [{ kind: "text", soft: true, text: `Griffity Studios also pays Rs ${money(s.companySsf)} into your SSF account for this month. This is not taken from your salary.` } as Block] : []),
      { kind: "signatures", people: [[getSetting("pay").signer, `For ${getSetting("paper").name}`]] },
    ], note: "Private. Only for the employee named above." } };
  }
  if (what === "letter" && ranks("letters")) {
    const f = getLetter(user, id);
    return f && { name: `${f.title} ${f.letter.number}`, document: { title: f.letter.cancelled !== null ? `${f.title}, cancelled` : f.title, about: f.letter.department, side: [["Reference", f.letter.number]], blocks: [...f.paragraphs.map((text): Block => ({ kind: "text", text })), { kind: "signatures", people: [[f.signer, `For ${f.paper.name}`], [f.letter.recipient, "Received by"]] }] } };
  }
  if (what === "references" && ranks("references")) {
    const list = listReferences(user).filter((r) => r.date.startsWith(year));
    return { name: `Reference numbers ${year}`, document: { title: `Reference numbers ${year}`, wide: true, blocks: [{ kind: "table", columns: [col("Number", 2.6), col("Date", 1.3), col("For", 3.4), col("To", 2.4), col("Made by", 1.8), col("", 1.4)], rows: list.map((r) => [r.number, date(r.date), r.title, r.recipient, r.by, r.cancelled !== null ? "Cancelled" : ""]), empty: `No numbers in ${year}.` }] } };
  }
  if (what === "reports") {
    const blocks: Block[] = [];
    const m = moneyByMonth(user, year);
    if (m) {
      blocks.push({ kind: "heading", text: `Money in ${year}` }, { kind: "table", columns: [col("Month", 2), right("Invoiced", 2), right("Received", 2), right("Bills", 2), right("Paid out", 2)], rows: m.months.filter((x) => x.invoiced || x.received || x.billed || x.paid).map((x) => [months[Number(x.month) - 1], money(x.invoiced), money(x.received), money(x.billed), money(x.paid)]), total: ["Total", money(m.totals.invoiced), money(m.totals.received), money(m.totals.billed), money(m.totals.paid)], empty: `Nothing recorded in ${year}.` });
      const late = outstanding(user);
      blocks.push({ kind: "heading", text: "Still to be paid by clients" }, { kind: "table", columns: [col("Invoice", 2.6), col("Client", 3), col("Due", 1.5), right("Balance", 1.8)], rows: late.map((r) => [r.number, r.client, date(r.due), money(r.balance)]), total: ["Total", "", "", money(late.reduce((t, r) => t + r.balance, 0))], empty: "Nothing is owed right now." });
    }
    const p = projectsByStatus(user);
    if (p) blocks.push({ kind: "heading", text: "Projects by status" }, { kind: "table", columns: [col("Status", 4), right("Projects", 1)], rows: p.map((x) => [x.status, String(x.count)]), empty: "No projects yet." });
    const l = lettersByKind(user, year);
    if (l) blocks.push({ kind: "heading", text: `Letters and contracts in ${year}` }, { kind: "table", columns: [col("Kind", 4), right("Made", 1)], rows: l.map((x) => [x.name, String(x.count)]), empty: `None in ${year}.` });
    const pay = payrollByMonth(user, year);
    if (pay) blocks.push({ kind: "heading", text: `Payroll in ${year}` }, { kind: "table", columns: [col("Month", 3), right("People", 1), right("Net pay", 2), right("Total cost", 2)], rows: pay.map((x) => [months[Number(x.month) - 1], String(x.people), money(x.net), money(x.cost)]), empty: `No paid months in ${year}.` });
    return blocks.length ? { name: `Report ${year}`, document: { title: `Report ${year}`, about: ranks("money") >= 2 || ranks("work") >= 2 ? "Whole company" : "Your department", blocks } } : null;
  }
  return null;
}

// ----- What a client can take along -----

export function portalPaper(client: { clientId: number; clientName: string }, what: string, id: number): Made {
  if (what === "invoice") { const i = portalInvoice(client.clientId, id); return i && invoicePaper({ ...i, vatOn: i.vatOn === 1 }); }
  if (what === "statement") return statementPaper({ id: client.clientId, name: client.clientName });
  if (what === "project") {
    const f = portalProject(client.clientId, id);
    return f && projectPaper({ ...f.project, client: client.clientName, milestones: f.milestones, list: f.tasks, history: f.history.slice(0, 15), inside: false });
  }
  return null;
}
