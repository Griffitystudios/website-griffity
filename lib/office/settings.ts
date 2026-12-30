import "server-only";
import { log, one as person } from "@/lib/cms/db";
import { Problem } from "@/lib/cms/clean";
import { empty, type State as Festivals } from "@/lib/festivals/dates";
import { isClosed, open, opensAt, untilTime, type Maintenance } from "@/lib/maintenance";
import { all, one, run } from "./db";

/** What is printed on invoices, letters and other papers */
export type Paper = { name: string; code: string; address: string; phones: string; email: string; website: string; pan: string };
/** `bcc` gets a copy of every email. `invoices` is the one address for everything about money: it sends the invoices and receipts, and is printed on them. */
export type Mail = { bcc: string; invoices: string };
export type Letterhead = { /** The big light g */ mark: boolean; awards: boolean };
export type Mailbox = { address: string; /** Locked, see mailer.ts */ password: string };
export type Vat = { on: boolean; start: string };
/** Office hours. Weekdays are 0 (Sunday) to 6. `since` is the first day attendance counts. */
export type Hours = { start: string; end: string; weekdays: number[]; late: number; since: string };
/** Rates change with the budget every year, so they are settings. Income limits are rupees a year; the last one has no limit. */
export type PayRules = { year: string; slabs: { upTo: number | null; rate: number }[]; ssfStaff: number; ssfCompany: number; ssfMost: number; overtime: number; payday: number; signer: string };
export type Security = { codeForAll: boolean };
/** Attendance with the code at the door and everyone's own phone. `key` makes the codes, `pair` is the hash of a link that works once, `screen` the hash of the paired screen. */
export type Door = { on: boolean; wifi: boolean; networks: { address: string; name: string }[]; key: string; pair: string; pairUntil: number; screen: string };

const first = {
  paper: { name: "Griffity Studios Pvt. Ltd.", code: "GS", address: "Shovahiti, Mahalaxmisthan, Lalitpur 44600, Nepal", phones: "+977 9861292675, +977 9810967545", email: "info@griffitystudios.com", website: "griffitystudios.com", pan: "" } as Paper,
  /** The real mailbox. The other addresses are aliases of it. */
  mailbox: { address: "info@griffitystudios.com", password: "" } as Mailbox,
  /** Letters, minutes and board papers. The details on it are the ones in `paper`. */
  letterhead: { mark: true, awards: true } as Letterhead,
  mail: { bcc: "griffitystudios@gmail.com", invoices: "sales@griffitystudios.com" } as Mail,
  vat: { on: false, start: "" } as Vat,
  security: { codeForAll: false } as Security,
  festivals: empty as Festivals,
  /** Also read by middleware.ts */
  maintenance: open as Maintenance,
  door: { on: false, wifi: false, networks: [], key: "", pair: "", pairUntil: 0, screen: "" } as Door,
  hours: { start: "10:00", end: "17:00", weekdays: [1, 2, 3, 4, 5], late: 15, since: "" } as Hours,
  pay: {
    year: "2083/84",
    slabs: [{ upTo: 1_000_000, rate: 1 }, { upTo: 1_500_000, rate: 10 }, { upTo: 2_500_000, rate: 20 }, { upTo: 4_000_000, rate: 27 }, { upTo: null, rate: 29 }],
    ssfStaff: 11, ssfCompany: 20, ssfMost: 500_000, overtime: 1.5, payday: 0, signer: "",
  } as PayRules,
};
type Key = keyof typeof first;

export function getSetting<K extends Key>(key: K): (typeof first)[K] {
  const row = one<{ data: string }>("SELECT data FROM settings WHERE key = ?", key);
  return { ...first[key], ...(row ? JSON.parse(row.data) : {}) };
}
const store = (key: Key, data: object, by: string) =>
  run("INSERT INTO settings (key, data, updated_at, updated_by) VALUES (?, ?, ?, ?) ON CONFLICT (key) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at, updated_by = excluded.updated_by", key, JSON.stringify(data), Date.now(), by);

export const text = (value: unknown, label: string, max: number) => {
  const clean = typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
  if (clean.length > max) throw new Problem(`“${label}” is too long.`);
  return clean;
};
/** Short codes inside reference numbers: letters and digits only, so the number stays easy to read */
export const shortCode = (value: unknown, label: string) => {
  const code = text(value, label, 8);
  if (!/^[A-Za-z0-9]{1,8}$/.test(code)) throw new Problem(`“${label}” needs 1 to 8 letters or numbers, without spaces.`);
  return code;
};

export const saveFestivals = (festivals: Festivals, by: string) => store("festivals", festivals, by);
export const saveDoor = (door: Door, by: string) => store("door", door, by);

export function savePaper(input: Paper, by: string) {
  const paper: Paper = {
    name: text(input.name, "Company name", 100), code: shortCode(input.code, "Company code"), address: text(input.address, "Address", 160), phones: text(input.phones, "Phone numbers", 100), email: text(input.email, "Email", 120), website: text(input.website, "Website", 120),
    pan: text(input.pan, "PAN", 20),
  };
  if (!paper.name) throw new Problem("“Company name” is empty.");
  if (paper.pan && !/^\d{9}$/.test(paper.pan)) throw new Problem("A PAN has 9 digits.");
  store("paper", paper, by);
  log(by, "Changed the company details for papers");
}

export function saveLetterhead(input: Letterhead, by: string) {
  store("letterhead", { mark: input.mark === true, awards: input.awards === true }, by);
  log(by, "Changed the letterhead");
}
export const saveMailbox = (mailbox: Mailbox, by: string) => store("mailbox", mailbox, by);
export function saveMail(input: Mail, by: string) {
  const bcc = text(input.bcc, "Copy to", 160).toLowerCase();
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(bcc)) throw new Problem("Check the email address for the copies.");
  const invoices = text(input.invoices, "Invoices and receipts", 160).toLowerCase();
  if (!one("SELECT 1 FROM senders WHERE address = ? AND kind = 'shared'", invoices)) throw new Problem("Choose the address for invoices and receipts.");
  store("mail", { bcc, invoices }, by);
  log(by, `Invoices and receipts go out from ${invoices}, copies go to ${bcc}`);
}

export const isDay = (day: string) => /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(day));
export function saveVat(input: Vat, by: string) {
  const before = getSetting("vat");
  if (input.on && !isDay(input.start)) throw new Problem("Choose the date your VAT registration starts.");
  if (input.on && !getSetting("paper").pan) throw new Problem("Fill in your PAN above and save it first. It is also your VAT number.");
  const vat: Vat = { on: input.on === true, start: input.on ? input.start : "" };
  if (vat.on === before.on && vat.start === before.start) return;
  store("vat", vat, by);
  log(by, vat.on ? `Turned VAT on from ${vat.start}` : "Turned VAT off");
}
/** Papers ask this with their own date, so old papers never change when VAT is turned on. */
export const vatOn = (day: string) => {
  const vat = getSetting("vat");
  return vat.on && day >= vat.start;
};

export function saveSecurity(input: Security, by: string) {
  store("security", { codeForAll: input.codeForAll === true }, by);
  log(by, input.codeForAll ? "Made the phone code needed for everyone" : "Made the phone code optional");
}

export function saveMaintenance(input: Pick<Maintenance, "on" | "until" | "auto">, by: string) {
  const on = input.on === true, until = on && typeof input.until === "string" ? input.until : "";
  if (until && (!/^20\d\d-\d\d-\d\dT([01]\d|2[0-3]):[0-5]\d$/.test(until) || !(untilTime(until) > Date.now()))) throw new Problem("Choose a time that is still to come.");
  const before = getSetting("maintenance"), closed = isClosed(before);
  if (!on && !closed) return;
  store("maintenance", { on, until, auto: on && Boolean(until) && input.auto === true, at: closed && on ? before.at : Date.now(), by: closed && on ? before.by : by }, by);
  log(by, !on ? "Opened the website again" : `${closed ? "Changed the maintenance time" : "Closed the website for maintenance"}: opens ${opensAt(until) || "when someone opens it"}`);
}

export function saveHours(input: Hours, by: string) {
  const time = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (!time.test(input.start) || !time.test(input.end) || input.start >= input.end) throw new Problem("Choose when the office opens and closes.");
  const weekdays = [...new Set((Array.isArray(input.weekdays) ? input.weekdays : []).map(Number))].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).sort();
  if (!weekdays.length) throw new Problem("Choose at least one working day.");
  const late = Number(input.late);
  if (!Number.isInteger(late) || late < 0 || late > 180) throw new Problem("Choose 0 to 180 minutes.");
  if (!isDay(input.since)) throw new Problem("Choose the first day that attendance counts.");
  store("hours", { start: input.start, end: input.end, weekdays, late, since: input.since }, by);
  log(by, "Changed the office hours");
}

export function savePayRules(input: PayRules, by: string) {
  const number = (value: unknown, label: string, max: number) => {
    const n = Number(value);
    if (value === "" || value === null || !Number.isFinite(n) || n < 0 || n > max) throw new Problem(`Check “${label}”.`);
    return n;
  };
  const slabs = (Array.isArray(input.slabs) ? input.slabs : []).slice(0, 10).map((s, i, all) => ({ upTo: i === all.length - 1 ? null : number(s.upTo, "Income up to", 1e10), rate: number(s.rate, "Tax rate", 100) }));
  if (!slabs.length || slabs.some((s, i) => i > 0 && s.upTo !== null && s.upTo <= slabs[i - 1].upTo!)) throw new Problem("Each income limit must be higher than the one before.");
  const payday = number(input.payday, "Pay day", 28);
  if (!Number.isInteger(payday)) throw new Problem("Check “Pay day”.");
  store("pay", { year: text(input.year, "Tax year", 20), slabs, ssfStaff: number(input.ssfStaff, "SSF from the employee", 100), ssfCompany: number(input.ssfCompany, "SSF from the company", 100), ssfMost: number(input.ssfMost, "Most SSF without tax", 1e9), overtime: number(input.overtime, "Overtime", 10), payday, signer: text(input.signer, "Signed by", 100) }, by);
  log(by, "Changed the payroll rules");
}

// ----- Departments and kinds of papers -----

export type Department = { id: number; name: string; code: string; active: boolean; /** Can approve leave of this department */ head: number | null };
export const getDepartments = () => all<{ id: number; name: string; code: string; active: number; head: number | null }>("SELECT id, name, code, active, head_id AS head FROM departments ORDER BY active DESC, name COLLATE NOCASE").map((d): Department => ({ ...d, active: d.active === 1 }));
export function saveDepartment(id: number | null, input: { name: string; code: string; active: boolean; head: number | null }, by: string) {
  const name = text(input.name, "Name", 80);
  const code = shortCode(input.code, "Short code");
  if (!name) throw new Problem("“Name” is empty.");
  const same = one<{ name: string }>("SELECT name FROM departments WHERE (name = ? OR code = ?) AND id <> ?", name, code, id ?? -1);
  if (same) throw new Problem(`${same.name} already uses this name or code.`);
  const head = person("SELECT id FROM users WHERE id = ?", Number(input.head ?? -1)) ? Number(input.head) : null;
  if (id === null) run("INSERT INTO departments (name, code, head_id) VALUES (?, ?, ?)", name, code, head);
  else run("UPDATE departments SET name = ?, code = ?, active = ?, head_id = ? WHERE id = ?", name, code, input.active ? 1 : 0, head, id);
  log(by, `Saved the department ${name} (${code})`);
}

export type ReferenceType = { code: string; name: string; active: boolean };
export const getTypes = () => all<{ code: string; name: string; active: number }>("SELECT * FROM reference_types ORDER BY active DESC, code = 'DOC' DESC, name COLLATE NOCASE").map((t): ReferenceType => ({ ...t, active: t.active === 1 }));
export function saveType(old: string | null, input: { name: string; code: string; active: boolean }, by: string) {
  const name = text(input.name, "Name", 60);
  const code = shortCode(input.code, "Short code").toUpperCase();
  if (!name) throw new Problem("“Name” is empty.");
  if (one("SELECT code FROM reference_types WHERE code = ? AND code <> ?", code, old ?? "")) throw new Problem("This code is already used.");
  if (old === null) run("INSERT INTO reference_types (code, name) VALUES (?, ?)", code, name);
  else run("UPDATE reference_types SET code = ?, name = ?, active = ? WHERE code = ?", code, name, input.active ? 1 : 0, old);
  log(by, `Saved the kind of paper ${name} (${code})`);
}
