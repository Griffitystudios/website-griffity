import "server-only";
import { type User } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { all as people, log } from "@/lib/cms/db";
import type { Permissions } from "@/lib/cms/schema";
import { all, one, run, together } from "./db";
import { getDepartments, getSetting, isDay, text } from "./settings";

// Attendance, leave and staff details. Every time and day is Nepal time.

export type Member = { id: number; name: string; email: string; active: boolean; department: number | null; departmentName: string; admin: boolean; level: number; position: string; kind: string; phone: string; emergency: string; joined: string; left: string; /** Month and day, 06-20. Nobody has to give the year. */ birthday: string; /** Day the account was made, used when the first day of work is not filled in */ added: string; checksIn: boolean };
type Staff = { user_id: number; position: string; kind: string; phone: string; emergency: string; joined: string; left_on: string; birthday: string; checks_in: number };

const NEPAL = 345 * 60_000;
export const now = () => {
  const local = new Date(Date.now() + NEPAL).toISOString();
  return { day: local.slice(0, 10), time: local.slice(11, 16) };
};
const DAY = 86_400_000;
const utc = (day: string) => Date.parse(`${day}T00:00:00Z`);
const shift = (day: string, days: number) => new Date(utc(day) + days * DAY).toISOString().slice(0, 10);
const daysBetween = (first: string, last: string) => Array.from({ length: Math.round((utc(last) - utc(first)) / DAY) + 1 }, (_, i) => shift(first, i));
const weekday = (day: string) => new Date(utc(day)).getUTCDay();
const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const realDay = (day: unknown): day is string => typeof day === "string" && isDay(day) && shift(day, 0) === day;

// ----- Who -----

export function getMembers(): Member[] {
  const departments = new Map(getDepartments().map((d) => [d.id, d.name]));
  const staff = new Map(all<Staff>("SELECT * FROM staff").map((s) => [s.user_id, s]));
  return people<{ id: number; name: string; email: string; active: number; department_id: number | null; admin: number; permissions: string; created_at: number }>("SELECT u.id, u.name, u.email, u.active, u.created_at, u.department_id, r.admin, r.permissions FROM users u JOIN roles r ON r.id = u.role_id ORDER BY u.name COLLATE NOCASE").map((u) => {
    const s = staff.get(u.id);
    return { id: u.id, name: u.name, email: u.email, active: u.active === 1, department: u.department_id, departmentName: departments.get(u.department_id ?? -1) ?? "", admin: u.admin === 1, level: u.admin ? 3 : ((JSON.parse(u.permissions) as Permissions).team ?? 0), position: s?.position ?? "", kind: s?.kind ?? "Full-time", phone: s?.phone ?? "", emergency: s?.emergency ?? "", joined: s?.joined ?? "", left: s?.left_on ?? "", birthday: s?.birthday ?? "", added: new Date(u.created_at + NEPAL).toISOString().slice(0, 10), checksIn: (s?.checks_in ?? 1) === 1 };
  });
}
const level = (user: User) => (user.admin ? 3 : (user.permissions.team ?? 0));
const headOf = (user: User) => getDepartments().filter((d) => d.head === user.id).map((d) => d.id);

/** What this person may do for others: admins and HR for everyone, a department head for the own department. */
export function powers(user: User) {
  const heads = level(user) ? headOf(user) : [];
  const leads = (m: { id: number; department: number | null }) => (level(user) >= 3 || (m.department !== null && heads.includes(m.department))) && (m.id !== user.id || user.admin);
  const sees = (m: { id: number; department: number | null }) => level(user) >= 2 || (m.department !== null && heads.includes(m.department));
  return { leads, sees, others: level(user) >= 2 || heads.length > 0, rules: level(user) >= 3 };
}
function led(user: User, id: number) {
  const member = getMembers().find((m) => m.id === id);
  if (!member || !powers(user).leads(member)) throw new Problem(id === user.id ? "Someone else has to do this for you." : "Your role does not allow this.");
  return member;
}

// ----- Check in and check out -----

type Row = { user_id: number; day: string; came: string; went: string | null; place: string; changed: string | null; how: string; note: string };
export const todayOf = (user: User) => one<Row>("SELECT * FROM attendance WHERE user_id = ? AND day = ?", user.id, now().day);
export const keepsAttendance = (user: User) => level(user) > 0 && (one<{ checks_in: number }>("SELECT checks_in FROM staff WHERE user_id = ?", user.id)?.checks_in ?? 1) === 1;

/** `how` is door, home or machine when it was proven, and empty for the plain button */
export function checkIn(user: User, place: string, how = "") {
  if (!keepsAttendance(user)) throw new Problem("You do not need to check in.");
  if (place !== "office" && place !== "home") throw new Problem("Choose office or home.");
  const { day, time } = now();
  const away = one<{ name: string }>("SELECT k.name FROM leaves l JOIN leave_kinds k ON k.id = l.kind_id WHERE l.user_id = ? AND l.state = 'approved' AND l.half = 0 AND k.home = 0 AND ? BETWEEN l.first AND l.last", user.id, day);
  if (away) throw new Problem(`You have ${away.name.toLowerCase()} today. Take the leave back first if you are working.`);
  if (!run("INSERT OR IGNORE INTO attendance (user_id, day, came, place, how) VALUES (?, ?, ?, ?, ?)", user.id, day, time, place, how).changes) throw new Problem("You already checked in today.");
}
export function checkOut(user: User, note = "") {
  const { day, time } = now();
  if (!run("UPDATE attendance SET went = ?, note = ? WHERE user_id = ? AND day = ? AND went IS NULL", time, note, user.id, day).changes) throw new Problem("You are not checked in.");
}
/** For someone who pressed Check out too early */
export function undoCheckOut(user: User) {
  const row = todayOf(user);
  if (!row?.went) return;
  if (row.changed) throw new Problem("Your times were corrected today. Ask the person who did it.");
  run("UPDATE attendance SET went = NULL WHERE user_id = ? AND day = ?", user.id, now().day);
}

/** Corrections keep the reason and who made them. Without a time to come, the day is emptied. */
export function correctDay(user: User, id: number, day: string, input: { came: string; went: string; place: string; reason: string }) {
  const member = led(user, id);
  if (!realDay(day) || day > now().day) throw new Problem("Choose today or an earlier day.");
  const reason = text(input.reason, "Why?", 200);
  if (!reason) throw new Problem("Write why you change it.");
  const time = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (!input.came) {
    if (input.went) throw new Problem("Fill in when they came too.");
    run("DELETE FROM attendance WHERE user_id = ? AND day = ?", id, day);
    return log(user.name, `Emptied the attendance of ${member.name} on ${day}: ${reason}`);
  }
  if (!time.test(input.came) || (input.went && !time.test(input.went))) throw new Problem("Write the times like 10:00.");
  if (input.went && input.went <= input.came) throw new Problem("They cannot leave before they came.");
  run("INSERT INTO attendance (user_id, day, came, went, place, changed) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (user_id, day) DO UPDATE SET came = excluded.came, went = excluded.went, place = excluded.place, changed = excluded.changed, how = ''", id, day, input.came, input.went || null, input.place === "home" ? "home" : "office", `${user.name}: ${reason}`);
  log(user.name, `Corrected the attendance of ${member.name} on ${day}: ${reason}`);
}

// ----- A month of attendance -----

export type DayRow = { day: string; state: "present" | "leave" | "absent" | "off" | "holiday" | "none"; came: string | null; went: string | null; home: boolean; late: boolean; worked: number; note: string; changed: string | null; /** What they wrote when they checked out at home */ did: string };
export type Total = { present: number; home: number; late: number; leave: number; unpaid: number; absent: number; open: number; worked: number };
export type MonthOf = { id: number; name: string; department: string; canCorrect: boolean; days: DayRow[]; total: Total };

export const goodMonth = (value: unknown) => (typeof value === "string" && /^20\d\d-(0[1-9]|1[0-2])$/.test(value) ? value : now().day.slice(0, 7));

/** `full` shows what kind of leave it was. Other people only see that someone is away. */
function month(members: Member[], ym: string, leads: (m: Member) => boolean): MonthOf[] {
  const today = now();
  const hours = getSetting("hours");
  const first = `${ym}-01`;
  const last = shift(shift(first, 31).slice(0, 8) + "01", -1);
  const days = daysBetween(first, last);
  const holidays = new Map(all<{ day: string; name: string }>("SELECT day, name FROM holidays WHERE day BETWEEN ? AND ?", first, last).map((h) => [h.day, h.name]));
  const rows = new Map(all<Row>("SELECT * FROM attendance WHERE day BETWEEN ? AND ?", first, last).map((r) => [`${r.user_id} ${r.day}`, r]));
  const leaves = Map.groupBy(all<{ user_id: number; first: string; last: string; half: number; name: string; home: number; paid: number }>("SELECT l.user_id, l.first, l.last, l.half, k.name, k.home, k.paid FROM leaves l JOIN leave_kinds k ON k.id = l.kind_id WHERE l.state = 'approved' AND l.first <= ? AND l.last >= ?", last, first), (l) => l.user_id);
  return members.map((m) => {
    const total: Total = { present: 0, home: 0, late: 0, leave: 0, unpaid: 0, absent: 0, open: 0, worked: 0 };
    const mine = leaves.get(m.id) ?? [];
    const start = m.joined || m.added;
    const since = start > hours.since ? start : hours.since;
    const list = days.map((day): DayRow => {
      const row = rows.get(`${m.id} ${day}`);
      const works = hours.weekdays.includes(weekday(day)) && !holidays.has(day);
      const here = works ? mine.filter((l) => l.first <= day && l.last >= day) : [];
      const leave = here.find((l) => !l.home);
      const kind = leave ? (leads(m) ? leave.name : "Leave") + (leave.half ? ", half day" : "") : "";
      if (leave && (leave.half || !row)) {
        total.leave += leave.half ? 0.5 : 1;
        if (!leave.paid) total.unpaid += leave.half ? 0.5 : 1;
      }
      if (row) {
        const worked = row.went ? minutes(row.went) - minutes(row.came) : 0;
        const late = works && !leave && minutes(row.came) > minutes(hours.start) + hours.late;
        const open = !row.went && day < today.day;
        total.present += 1;
        total.worked += worked;
        if (row.place === "home") total.home += 1;
        if (late) total.late += 1;
        if (open) total.open += 1;
        return { day, state: "present", came: row.came, went: row.went, home: row.place === "home", late, worked, changed: row.changed, did: leads(m) || row.user_id === m.id ? row.note : "", note: [kind, row.place === "home" && works && !here.some((l) => l.home) ? "not asked before" : "", open ? "No check-out" : "", !works ? (holidays.get(day) ?? "Day off") : ""].filter(Boolean).join(" · ") };
      }
      const empty = { day, came: null, went: null, home: false, late: false, worked: 0, changed: null, did: "" };
      if (leave && !leave.half) return { ...empty, state: "leave", note: kind };
      if (holidays.has(day)) return { ...empty, state: "holiday", note: holidays.get(day)! };
      if (!works) return { ...empty, state: "off", note: "" };
      if (day >= today.day || day < since || !since || (m.left && day > m.left) || !m.checksIn) return { ...empty, state: "none", note: kind };
      total.absent += leave ? 0.5 : 1;
      return { ...empty, state: "absent", note: kind };
    });
    return { id: m.id, name: m.name, department: m.departmentName, canCorrect: leads(m), days: list, total };
  });
}
export const myMonth = (user: User, ym: string): MonthOf => ({ ...month(getMembers().filter((m) => m.id === user.id), ym, () => true)[0], canCorrect: false });
export function teamMonth(user: User, ym: string) {
  const { sees, leads } = powers(user);
  const list = month(getMembers().filter((m) => sees(m) && (m.level > 0 || !m.active)), ym, leads);

  const active = new Set(getMembers().filter((m) => m.active && m.checksIn).map((m) => m.id));
  // People who left, or do not check in, are only shown in months where they have something
  return list.filter((m) => active.has(m.id) || m.total.present || m.total.leave);
}

/** Working days, worked, on paid leave and not paid, for payroll */
export function payDays(members: Member[], ym: string) {
  const { weekdays } = getSetting("hours");
  const holidays = new Set(getHolidays().map((h) => h.day));
  const first = `${ym}-01`;
  const last = shift(shift(first, 31).slice(0, 8) + "01", -1);
  const days = daysBetween(first, last).filter((d) => weekdays.includes(weekday(d)));
  const months = new Map(month(members, ym, () => false).map((m) => [m.id, m.total]));
  // Holidays are paid, so they count as working days here
  return new Map(members.map((m) => {
    const t = months.get(m.id)!;
    const employed = days.filter((d) => (!m.joined || d >= m.joined) && (!m.left || d <= m.left));
    // Someone who does not check in is taken to have worked every day without leave
    const worked = m.checksIn ? t.present : Math.max(0, employed.filter((d) => !holidays.has(d)).length - t.leave);
    return [m.id, { working: days.length, employed: employed.length, worked, paidLeave: t.leave - t.unpaid, unpaidLeave: t.unpaid, absent: t.absent }];
  }));
}
export const lastDay = (ym: string) => shift(shift(`${ym}-01`, 31).slice(0, 8) + "01", -1);
/** Every working day of a month except holidays, newest last */
export function openDays(ym: string) {
  const { weekdays } = getSetting("hours");
  const holidays = new Set(getHolidays().map((h) => h.day));
  return daysBetween(`${ym}-01`, lastDay(ym)).filter((d) => weekdays.includes(weekday(d)) && !holidays.has(d));
}

export function attendanceCsv(user: User, ym: string) {
  const cell = (value: unknown) => {
    const plain = String(value ?? "");
    return `"${(/^[=+\-@\t\r]/.test(plain) ? `'${plain}` : plain).replace(/"/g, '""')}"`;
  };
  const rows = teamMonth(user, ym).map((m) => [m.name, m.department, m.total.present, m.total.home, m.total.late, m.total.leave, m.total.absent, m.total.open, (m.total.worked / 60).toFixed(1)]);
  return `\ufeff${[["Name", "Department", "Days worked", "From home", "Late", "Leave days", "Absent", "No check-out", "Hours"], ...rows].map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`;
}

/** Everyone this person may see, and where they are today */
export function whoIsHere(user: User) {
  const today = now();
  return teamMonth(user, today.day.slice(0, 7)).map((m) => ({ id: m.id, name: m.name, department: m.department, ...m.days.find((d) => d.day === today.day)! }));
}

// ----- Leave -----

export type Kind = { id: number; name: string; days: number | null; paid: boolean; home: boolean; active: boolean };
export const getKinds = () => all<{ id: number; name: string; days: number | null; paid: number; home: number; active: number }>("SELECT * FROM leave_kinds ORDER BY active DESC, id").map((k): Kind => ({ ...k, paid: k.paid === 1, home: k.home === 1, active: k.active === 1 }));

const half = (value: unknown) => {
  const days = Number(value);
  if (!Number.isFinite(days) || days < 0 || days > 366 || days * 2 !== Math.round(days * 2)) throw new Problem("Write days like 12 or 6.5.");
  return days;
};
const optional = (value: unknown) => (value === null || value === "" || value === undefined ? null : half(value));

export function saveKind(id: number | null, input: { name: string; days: string | number | null; paid: boolean; home: boolean; active: boolean }, by: string) {
  const name = text(input.name, "Name", 60);
  if (!name) throw new Problem("“Name” is empty.");
  if (one("SELECT id FROM leave_kinds WHERE name = ? AND id <> ?", name, id ?? -1)) throw new Problem("This name is already used.");
  const days = optional(input.days);
  if (id === null) run("INSERT INTO leave_kinds (name, days, paid, home) VALUES (?, ?, ?, ?)", name, days, input.paid ? 1 : 0, input.home ? 1 : 0);
  else run("UPDATE leave_kinds SET name = ?, days = ?, paid = ?, home = ?, active = ? WHERE id = ?", name, days, input.paid ? 1 : 0, input.home ? 1 : 0, input.active ? 1 : 0, id);
  log(by, `Saved the leave ${name}${days === null ? "" : ` (${days} days a year)`}`);
}

export type Balance = { id: number; name: string; days: number | null; used: number; waiting: number };
export function balances(id: number, year: string): Balance[] {
  const own = new Map(all<{ kind_id: number; days: number }>("SELECT kind_id, days FROM leave_days WHERE user_id = ?", id).map((d) => [d.kind_id, d.days]));
  const sums = all<{ kind_id: number; state: string; days: number }>("SELECT kind_id, state, SUM(days) AS days FROM leaves WHERE user_id = ? AND state IN ('waiting', 'approved') AND first LIKE ? GROUP BY kind_id, state", id, `${year}-%`);
  const sum = (kind: number, state: string) => sums.find((s) => s.kind_id === kind && s.state === state)?.days ?? 0;
  return getKinds().filter((k) => k.active).map((k) => ({ id: k.id, name: k.name, days: own.get(k.id) ?? k.days, used: sum(k.id, "approved"), waiting: sum(k.id, "waiting") }));
}

/** Working days only: weekends and holidays are not taken from anyone's leave. */
function countDays(first: string, last: string, isHalf: boolean) {
  const { weekdays } = getSetting("hours");
  const holidays = new Set(all<{ day: string }>("SELECT day FROM holidays WHERE day BETWEEN ? AND ?", first, last).map((h) => h.day));
  const days = daysBetween(first, last).filter((d) => weekdays.includes(weekday(d)) && !holidays.has(d)).length;
  return isHalf ? days / 2 : days;
}

export type LeaveInput = { kind: number; first: string; last: string; half: boolean; reason: string };
export type Leave = { id: number; userId: number; name: string; department: string; kind: string; first: string; last: string; half: boolean; days: number; reason: string; state: string; by: string | null; answer: string; at: number; canDecide: boolean; canTakeBack: boolean };

function readLeave(input: LeaveInput) {
  if (!realDay(input.first) || !realDay(input.last)) throw new Problem("Choose the days.");
  const isHalf = input.half === true;
  const last = isHalf ? input.first : input.last;
  if (last < input.first) throw new Problem("The last day is before the first day.");
  const today = now().day;
  if (input.first < shift(today, -60)) throw new Problem("This is too long ago. Ask HR to help you.");
  if (last > shift(today, 400)) throw new Problem("This is too far away.");
  if (last.slice(0, 4) !== input.first.slice(0, 4)) throw new Problem("Ask for the days of each year separately.");
  const days = countDays(input.first, last, isHalf);
  if (!days) throw new Problem("The office is closed on these days, so you need no leave.");
  return { first: input.first, last, isHalf, days };
}
export function previewLeave(user: User, input: LeaveInput) {
  const { days, first } = readLeave(input);
  const b = balances(user.id, first.slice(0, 4)).find((x) => x.id === Number(input.kind));
  return { days, left: b && b.days !== null ? Math.max(0, b.days - b.used - b.waiting) : null };
}

/** Saves the request and returns who can approve it, to email them. */
export function askLeave(user: User, input: LeaveInput) {
  const kind = getKinds().find((k) => k.id === Number(input.kind) && k.active);
  if (!kind) throw new Problem("Choose the kind of leave.");
  const { first, last, isHalf, days } = readLeave(input);
  const reason = text(input.reason, "Reason", 500);
  if (!reason) throw new Problem("Write a short reason.");
  together(() => {
    const same = one<{ first: string }>("SELECT first FROM leaves WHERE user_id = ? AND state IN ('waiting', 'approved') AND first <= ? AND last >= ?", user.id, last, first);
    if (same) throw new Problem("You already asked for leave on one of these days.");
    const balance = balances(user.id, first.slice(0, 4)).find((b) => b.id === kind.id)!;
    const left = balance.days === null ? null : balance.days - balance.used - balance.waiting;
    if (left !== null && days > left) throw new Problem(`You have ${Math.max(0, left)} ${left === 1 ? "day" : "days"} of ${kind.name.toLowerCase()} left. This is ${days}.`);
    run("INSERT INTO leaves (user_id, kind_id, first, last, half, days, reason, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", user.id, kind.id, first, last, isHalf ? 1 : 0, days, reason, Date.now());
  });
  log(user.name, `Asked for leave from ${first} to ${last}`);
  const heads = getDepartments().filter((d) => d.id === user.department).map((d) => d.head);
  return { first, last, tell: getMembers().filter((m) => m.active && m.id !== user.id && (m.level >= 3 || (m.level > 0 && heads.includes(m.id)))).map(({ name, email }) => ({ name, email })) };
}

const select = "SELECT l.id, l.user_id AS userId, k.name AS kind, l.first, l.last, l.half, l.days, l.reason, l.state, l.by, l.answer, l.at FROM leaves l JOIN leave_kinds k ON k.id = l.kind_id";
type Raw = Omit<Leave, "half" | "name" | "department" | "canDecide" | "canTakeBack"> & { half: number };
export function listLeaves(user: User) {
  const members = new Map(getMembers().map((m) => [m.id, m]));
  const { leads } = powers(user);
  const today = now().day;
  const full = (l: Raw): Leave => {
    const m = members.get(l.userId);
    const can = m ? leads(m) : false;
    return { ...l, half: l.half === 1, name: m?.name ?? "Someone", department: m?.departmentName ?? "", canDecide: can, canTakeBack: (l.state === "waiting" && l.userId === user.id) || (l.state === "approved" && (can || (l.userId === user.id && l.first > today))) };
  };
  return {
    mine: all<Raw>(`${select} WHERE l.user_id = ? ORDER BY l.first DESC LIMIT 100`, user.id).map(full),
    others: all<Raw>(`${select} WHERE l.user_id <> ? OR ? ORDER BY l.state = 'waiting' DESC, l.first DESC LIMIT 1000`, user.id, user.admin ? 1 : 0).map(full).filter((l) => l.canDecide),
  };
}
export const waitingLeaves = (user: User) => (powers(user).others ? listLeaves(user).others.filter((l) => l.state === "waiting").length : 0);

const find = (id: number) => one<Raw>(`${select} WHERE l.id = ?`, id);
export function decideLeave(user: User, id: number, yes: boolean, answer: string) {
  const leave = find(id);
  if (!leave) throw new Problem("This request was not found.");
  const member = led(user, leave.userId);
  const note = text(answer, "Answer", 300);
  if (!yes && !note) throw new Problem("Write why not, so they know.");
  if (!run("UPDATE leaves SET state = ?, by = ?, answer = ?, decided_at = ? WHERE id = ? AND state = 'waiting'", yes ? "approved" : "refused", user.name, note, Date.now(), id).changes) throw new Problem("Someone already answered this request. Reload the page.");
  log(user.name, `${yes ? "Approved" : "Did not approve"} the leave of ${member.name}, ${leave.first} to ${leave.last}`);
  return { name: member.name, email: member.email, first: leave.first, last: leave.last, note, self: member.id === user.id };
}
export function takeBackLeave(user: User, id: number) {
  const leave = listLeaves(user).mine.find((l) => l.id === id) ?? listLeaves(user).others.find((l) => l.id === id);
  if (!leave?.canTakeBack) throw new Problem("This leave cannot be taken back. Ask HR.");
  if (!run("UPDATE leaves SET state = 'taken back', by = ?, decided_at = ? WHERE id = ? AND state = ?", user.name, Date.now(), id, leave.state).changes) throw new Problem("Someone just changed this request. Reload the page.");
  log(user.name, `Took back the leave of ${leave.name}, ${leave.first} to ${leave.last}`);
}

// ----- Holidays -----

export type Holiday = { day: string; name: string };
export const getHolidays = () => all<Holiday>("SELECT day, name FROM holidays ORDER BY day");
/** A new holiday gives the day back to everyone who had leave on it. */
function recount(day: string) {
  for (const l of all<{ id: number; first: string; last: string; half: number }>("SELECT id, first, last, half FROM leaves WHERE state IN ('waiting', 'approved') AND first <= ? AND last >= ?", day, day)) run("UPDATE leaves SET days = ? WHERE id = ?", countDays(l.first, l.last, l.half === 1), l.id);
}
export function saveHoliday(first: string, last: string, name: string, by: string) {
  const clean = text(name, "Name", 80);
  if (!clean) throw new Problem("Write the name of the holiday.");
  const end = last || first;
  if (!realDay(first) || !realDay(end) || end < first) throw new Problem("Choose the day.");
  const days = daysBetween(first, end);
  if (days.length > 31) throw new Problem("Add at most 31 days at once.");
  together(() => {
    for (const day of days) {
      run("INSERT INTO holidays (day, name) VALUES (?, ?) ON CONFLICT (day) DO UPDATE SET name = excluded.name", day, clean);
      recount(day);
    }
  });
  log(by, `Added the holiday ${clean}, ${first}${end === first ? "" : ` to ${end}`}`);
}
export function removeHoliday(day: string, by: string) {
  const known = one<Holiday>("SELECT * FROM holidays WHERE day = ?", String(day));
  if (!known) return;
  together(() => { run("DELETE FROM holidays WHERE day = ?", known.day); recount(known.day); });
  log(by, `Removed the holiday ${known.name}, ${known.day}`);
}

// ----- Staff details -----

/** Who has a birthday today. Someone born on 29 February has it on the 28th in the other years. */
export function birthdays(day: string) {
  const short = day.slice(5), also = short === "02-28" && shift(day, 1).slice(5) === "03-01" ? "02-29" : short;
  return getMembers().filter((m) => m.active && (!m.left || m.left >= day) && (m.birthday === short || m.birthday === also)).map((m) => ({ id: m.id, name: m.name, email: m.email }));
}

export const staffKinds = ["Full-time", "Part-time", "Intern", "Contract"];
export type StaffRow = Member & { head: boolean; canChange: boolean; balances: Balance[]; own: Record<number, number> };
export function listStaff(user: User): StaffRow[] {
  const { sees, rules, leads } = powers(user);
  const heads = new Set(getDepartments().map((d) => d.head));
  const own = Map.groupBy(all<{ user_id: number; kind_id: number; days: number }>("SELECT * FROM leave_days"), (d) => d.user_id);
  const year = now().day.slice(0, 4);
  return getMembers().filter((m) => m.active && sees(m)).map((m) => ({
    ...m, head: heads.has(m.id), canChange: rules, emergency: rules || leads(m) ? m.emergency : "",
    balances: leads(m) ? balances(m.id, year) : [], own: Object.fromEntries((own.get(m.id) ?? []).map((d) => [d.kind_id, d.days])),
  }));
}
export type StaffInput = { position: string; kind: string; phone: string; emergency: string; joined: string; left: string; birthday: string; checksIn: boolean; days: Record<number, string> };
export function saveStaff(user: User, id: number, input: StaffInput) {
  if (!powers(user).rules) throw new Problem("Your role does not allow this.");
  const member = getMembers().find((m) => m.id === id);
  if (!member) throw new Problem("This person was not found.");
  if (input.joined && !realDay(input.joined)) throw new Problem("Choose the first day of work.");
  if (input.left && (!realDay(input.left) || (input.joined && input.left < input.joined))) throw new Problem("Check the last day of work.");
  if (input.birthday && !realDay(`2028-${input.birthday}`)) throw new Problem("Check the birthday.");
  const kinds = getKinds();
  const days = Object.entries(input.days ?? {}).filter(([kind]) => kinds.some((k) => k.id === Number(kind))).map(([kind, value]) => [Number(kind), optional(value)] as const);
  // HR cannot give themselves more leave
  const before = new Map(all<{ kind_id: number; days: number }>("SELECT kind_id, days FROM leave_days WHERE user_id = ?", id).map((d) => [d.kind_id, d.days]));
  if (id === user.id && !user.admin && days.some(([kind, value]) => (before.get(kind) ?? null) !== value)) throw new Problem("An admin has to change your own leave days.");
  together(() => {
    run("INSERT INTO staff (user_id, position, kind, phone, emergency, joined, left_on, birthday, checks_in) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (user_id) DO UPDATE SET position = excluded.position, kind = excluded.kind, phone = excluded.phone, emergency = excluded.emergency, joined = excluded.joined, left_on = excluded.left_on, birthday = excluded.birthday, checks_in = excluded.checks_in",
      id, text(input.position, "Position", 80), staffKinds.includes(input.kind) ? input.kind : "Full-time", text(input.phone, "Phone", 40), text(input.emergency, "Emergency contact", 120), input.joined || "", input.left || "", input.birthday || "", input.checksIn ? 1 : 0);
    for (const [kind, value] of days) {
      if (value === null) run("DELETE FROM leave_days WHERE user_id = ? AND kind_id = ?", id, kind);
      else run("INSERT INTO leave_days (user_id, kind_id, days) VALUES (?, ?, ?) ON CONFLICT (user_id, kind_id) DO UPDATE SET days = excluded.days", id, kind, value);
    }
  });
  log(user.name, `Changed the staff details of ${member.name}`);
}

/** People with records are turned off, never deleted, so attendance and the register keep their owner. */
export const hasRecords = (id: number) => Boolean(one("SELECT 1 FROM attendance WHERE user_id = ? UNION SELECT 1 FROM leaves WHERE user_id = ? UNION SELECT 1 FROM reference_numbers WHERE by_id = ? UNION SELECT 1 FROM salaries WHERE user_id = ? UNION SELECT 1 FROM advances WHERE user_id = ? UNION SELECT 1 FROM tasks WHERE assignee_id = ? UNION SELECT 1 FROM tasks WHERE by_id = ? UNION SELECT 1 FROM projects WHERE by_id = ? OR lead_id = ? UNION SELECT 1 FROM events WHERE by_id = ? LIMIT 1", id, id, id, id, id, id, id, id, id, id));
export function forgetStaff(id: number) {
  run("DELETE FROM staff WHERE user_id = ?", id);
  run("DELETE FROM leave_days WHERE user_id = ?", id);
  run("DELETE FROM phones WHERE user_id = ?", id);
  run("DELETE FROM machine_people WHERE user_id = ?", id);
  run("UPDATE departments SET head_id = NULL WHERE head_id = ?", id);
}
