import "server-only";
import { levelOf, type User } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { log } from "@/lib/cms/db";
import { all, one, run } from "./db";
import { makeReference, today } from "./references";
import { getSetting } from "./settings";
import { templateFor, type Template } from "./letter-templates";

export type Letter = { id: number; number: string; date: string; title: string; recipient: string; cancelled: string | null; by: string; byId: number; department: string; departmentId: number; template: string };
export type LetterInput = { template: string; date: string; values: Record<string, unknown> };

const day = (value: string) => new Date(`${value}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const plain = (value: unknown, max: number) => String(value ?? "").replace(/\r/g, "").replace(/[^\S\n]+/g, " ").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim().slice(0, max);

/** Checks every answer before a number is taken, so a bad form never uses up a number. */
function answers(template: Template, values: Record<string, unknown>) {
  const out: Record<string, string> = {};
  for (const field of template.fields) {
    const value = plain(values[field.key] ?? field.value ?? "", field.kind === "long" ? 4000 : 300);
    if (field.required && !value) throw new Problem(`Write “${field.label}”.`);
    if (value && field.kind === "date" && (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value)))) throw new Problem(`Choose a date for “${field.label}”.`);
    if (value && field.kind === "choice" && !field.options?.includes(value)) throw new Problem(`Choose “${field.label}” from the list.`);
    out[field.key] = value;
  }
  return out;
}

export function makeLetter(user: User, input: LetterInput): { id: number; number: string } {
  if (levelOf(user, "letters") < 1) throw new Problem("Your role does not allow this.");
  const template = templateFor(String(input.template));
  if (!template) throw new Problem("Choose a letter.");
  if (!user.department) throw new Problem("You are not in a department yet. Ask an admin to choose one for you under People.");
  const values = answers(template, input.values ?? {});
  const date = plain(input.date, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) throw new Problem("Choose a date.");
  const title = `${template.title} for ${values.name}`.slice(0, 200);
  // The number is taken from the reference register, so letters and other papers never share a number
  const made = makeReference(user, { department: user.department, type: template.type, date, title, recipient: values.name, note: "" });
  run("INSERT INTO letters (reference_id, template, fields, by, by_id, at) VALUES (?, ?, ?, ?, ?, ?)", made.id, template.key, JSON.stringify(values), user.name, user.id, Date.now());
  return { id: made.id, number: made.number };
}

const select = "SELECT r.id, r.number, r.date, r.title, r.recipient, r.cancelled, r.by, r.by_id AS byId, d.name AS department, r.department_id AS departmentId, l.template FROM letters l JOIN reference_numbers r ON r.id = l.reference_id JOIN departments d ON d.id = r.department_id";

/** Everyone in a department sees its letters. Level 2 and up sees every department's. */
const mayRead = (user: User, departmentId: number) => levelOf(user, "letters") >= 2 || user.department === departmentId;

export function listLetters(user: User, limit = 500) {
  if (levelOf(user, "letters") < 1) return [];
  return levelOf(user, "letters") >= 2
    ? all<Letter>(`${select} ORDER BY r.id DESC LIMIT ?`, limit)
    : all<Letter>(`${select} WHERE r.department_id = ? ORDER BY r.id DESC LIMIT ?`, user.department ?? -1, limit);
}

/** What the letter says: the template's wording with the answers filled in */
export function getLetter(user: User, id: number) {
  const row = one<Letter>(`${select} WHERE r.id = ?`, id);
  if (!row || !mayRead(user, row.departmentId)) return null;
  const template = templateFor(row.template);
  const fields = one<{ fields: string }>("SELECT fields FROM letters WHERE reference_id = ?", id);
  if (!template || !fields) return null;
  const values: Record<string, string> = JSON.parse(fields.fields);
  const paper = getSetting("paper");
  const filled: Record<string, string> = {
    ...values,
    company: paper.name,
    department: row.department,
    date: day(row.date),
    end_clause: values.end ? ` It ends on ${day(values.end)}.` : "",
    // Dates in the text read as “1 January 2027”, not as 2027-01-01
    ...Object.fromEntries(template.fields.filter((f) => f.kind === "date" && values[f.key]).map((f) => [f.key, day(values[f.key])])),
  };
  const paragraphs = template.body
    .map((line) => line.replace(/\{(\w+)\}/g, (whole, key: string) => (key in filled ? filled[key] : whole)))
    .flatMap((line) => line.split("\n"))
    .filter((line) => line.trim());
  return { letter: row, paragraphs, signer: getSetting("pay").signer, paper, title: template.title };
}

export function cancelLetter(user: User, id: number, reason: string): void {
  const row = one<Letter>(`${select} WHERE r.id = ?`, id);
  if (!row || !mayRead(user, row.departmentId)) throw new Problem("This letter was not found.");
  if (levelOf(user, "letters") < 3 && row.byId !== user.id) throw new Problem("Only the person who made it can cancel it.");
  if (row.cancelled !== null) throw new Problem("This letter is already cancelled.");
  const why = plain(reason, 200);
  if (!why) throw new Problem("Write why it is cancelled.");
  run("UPDATE reference_numbers SET cancelled = ? WHERE id = ?", why, id);
  log(user.name, `Cancelled the letter ${row.number}: ${why}`);
}
