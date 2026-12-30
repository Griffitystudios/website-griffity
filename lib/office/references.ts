import "server-only";
import { levelOf, type User } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { log } from "@/lib/cms/db";
import { all, one, run, together } from "./db";
import { asStyle } from "@/lib/nepali";
import { getSetting } from "./settings";

export type Reference = { id: number; number: string; department: string; departmentId: number; type: string; year: number; date: string; title: string; recipient: string; note: string; cancelled: string | null; by: string; byId: number; at: number };
export type ReferenceInput = { department: number; type: string; date: string; title: string; recipient: string; note: string; /** Only for numbers that were already used before this register */ count?: number | null; /** How its date is written on the paper */ style?: string };

const text = (value: unknown, label: string, max: number) => {
  const clean = typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
  if (clean.length > max) throw new Problem(`“${label}” is too long.`);
  return clean;
};
const details = (input: Pick<ReferenceInput, "title" | "recipient" | "note">) => {
  const title = text(input.title, "What is it for?", 200);
  if (title.length < 3) throw new Problem("Write what this number is for.");
  return { title, recipient: text(input.recipient, "Sent to", 160), note: text(input.note, "Note", 500) };
};
export const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kathmandu" });

/** People who only work with their own department see and make only those numbers. */
const mayUse = (user: User, department: number) => levelOf(user, "references") >= 2 || user.department === department;

/** GS-BS-DOC-2027-01-15-07: company, department, kind of paper, date, and a count that goes on through the whole year. Older numbers had only the year. */
const write = (company: string, department: string, type: string, date: string, count: number) => [company, department, type, date, String(count).padStart(2, "0")].join("-");

/** `trusted`: the caller already checked the department, for example for an invoice */
function place(user: User, input: Pick<ReferenceInput, "department" | "type" | "date">, trusted = false) {
  const department = one<{ id: number; name: string; code: string }>("SELECT id, name, code FROM departments WHERE id = ? AND active = 1", Number(input.department));
  if (!department || !(trusted || mayUse(user, department.id))) throw new Problem("Choose your department.");
  const type = one<{ code: string; name: string }>("SELECT code, name FROM reference_types WHERE code = ? AND active = 1", String(input.type));
  if (!type) throw new Problem("Choose the kind of paper.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || Number.isNaN(Date.parse(input.date))) throw new Problem("Choose a date.");
  const year = Number(input.date.slice(0, 4));
  if (Math.abs(year - Number(today().slice(0, 4))) > 1 && levelOf(user, "references") < 3) throw new Problem("The date must be this year, last year or next year.");
  return { department, type, year };
}
const nextCount = (department: number, type: string, year: number) => one<{ next: number }>("SELECT COALESCE(MAX(count), 0) + 1 AS next FROM reference_numbers WHERE department_id = ? AND type = ? AND year = ?", department, type, year)!.next;

/** The number that would come next. It is only taken when it is made. */
export function previewReference(user: User, input: Pick<ReferenceInput, "department" | "type" | "date">) {
  const { department, type, year } = place(user, input);
  return write(getSetting("paper").code, department.code, type.code, input.date, nextCount(department.id, type.code, year));
}

export function makeReference(user: User, input: ReferenceInput, trusted = false): Reference {
  const info = details(input);
  const old = input.count ? Number(input.count) : null;
  if (old !== null) {
    if (levelOf(user, "references") < 3) throw new Problem("Your role does not allow this.");
    if (!Number.isInteger(old) || old < 1 || old > 99_999) throw new Problem("Type only the last part of the old number, for example 7.");
  }
  // One transaction, so two people pressing the button together never get the same number
  const id = together(() => {
    const { department, type, year } = place(user, input, trusted);
    const count = old ?? nextCount(department.id, type.code, year);
    const number = write(getSetting("paper").code, department.code, type.code, input.date, count);
    if (one("SELECT id FROM reference_numbers WHERE number = ? OR (department_id = ? AND type = ? AND year = ? AND count = ?)", number, department.id, type.code, year, count)) throw new Problem(`${number} is already in the register.`);
    return Number(run("INSERT INTO reference_numbers (number, department_id, type, year, count, date, title, recipient, note, style, by, by_id, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", number, department.id, type.code, year, count, input.date, info.title, info.recipient, info.note, asStyle(input.style), user.name, user.id, Date.now()).lastInsertRowid);
  });
  const made = find(id)!;
  log(user.name, `Made the reference number ${made.number} for “${made.title}”`);
  return made;
}

const select = "SELECT r.id, r.number, d.name AS department, r.department_id AS departmentId, r.type, r.year, r.date, r.title, r.recipient, r.note, r.cancelled, r.by, r.by_id AS byId, r.at FROM reference_numbers r JOIN departments d ON d.id = r.department_id";
const find = (id: number) => one<Reference>(`${select} WHERE r.id = ?`, id);

export function listReferences(user: User, limit = 3000) {
  return levelOf(user, "references") >= 2 ? all<Reference>(`${select} ORDER BY r.id DESC LIMIT ?`, limit) : all<Reference>(`${select} WHERE r.department_id = ? ORDER BY r.id DESC LIMIT ?`, user.department ?? -1, limit);
}

/** The number itself can never be changed or deleted, only what is written about it. */
function mine(user: User, id: number, level: 2 | 3) {
  const found = find(id);
  if (!found || !mayUse(user, found.departmentId)) throw new Problem("This number was not found.");
  if (levelOf(user, "references") < level && found.byId !== user.id) throw new Problem("Only the person who made it can change it.");
  return found;
}
export function changeReference(user: User, id: number, input: Pick<ReferenceInput, "title" | "recipient" | "note">): Reference {
  const found = mine(user, id, 2);
  if (found.cancelled !== null) throw new Problem("This number was cancelled.");
  const info = details(input);
  run("UPDATE reference_numbers SET title = ?, recipient = ?, note = ? WHERE id = ?", info.title, info.recipient, info.note, id);
  log(user.name, `Changed the record of ${found.number}${found.title !== info.title ? `: “${found.title}” is now “${info.title}”` : ""}`);
  return find(id)!;
}
export function cancelReference(user: User, id: number, reason: string): Reference {
  const found = mine(user, id, 3);
  if (found.cancelled !== null) throw new Problem("This number is already cancelled.");
  const why = text(reason, "Reason", 200);
  if (!why) throw new Problem("Write why it is cancelled.");
  run("UPDATE reference_numbers SET cancelled = ? WHERE id = ?", why, id);
  log(user.name, `Cancelled ${found.number}: ${why}`);
  return find(id)!;
}

/** For Excel. A leading apostrophe stops Excel from running text such as =1+1 as a formula. */
export function referencesCsv(user: User) {
  const cell = (value: unknown) => {
    const plain = String(value ?? "");
    return `"${(/^[=+\-@\t\r]/.test(plain) ? `'${plain}` : plain).replace(/"/g, '""')}"`;
  };
  const rows = listReferences(user, -1).map((r) => [r.number, r.date, r.department, r.type, r.title, r.recipient, r.note, r.by, r.cancelled === null ? "In use" : `Cancelled: ${r.cancelled}`]);
  return `\ufeff${[["Reference no", "Date", "Department", "Type", "What it is for", "Sent to", "Note", "Made by", "State"], ...rows].map((row) => row.map(cell).join(",")).join("\r\n")}\r\n`;
}
