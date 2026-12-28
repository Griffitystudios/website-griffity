import "server-only";
import { levelOf, type User } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { log } from "@/lib/cms/db";
import { all, one, run } from "./db";

import { kinds } from "./record-kinds";
export { kinds };
export type { FieldDef, KindDef } from "./record-kinds";

export type RecordRow = { id: number; kind: string; title: string; data: Record<string, string>; department: string | null; departmentId: number | null; by: string; byId: number; at: number; updated: number };
type Raw = Omit<RecordRow, "data"> & { data: string };

const clean = (value: unknown, label: string, max: number) => {
  const v = String(value ?? "").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").replace(/[^\S\n]+/g, " ").trim();
  if (v.length > max) throw new Problem(`“${label}” is too long.`);
  return v;
};

/** Everyone sees announcements marked for everyone. Level 2 and up sees every department. */
function visible(user: User) {
  return levelOf(user, "records") >= 2 ? { sql: "1 = 1", args: [] as (number | string)[] } : { sql: "(r.department_id = ? OR r.department_id IS NULL)", args: [user.department ?? -1] };
}

export function listRecords(user: User, kind: string, limit = 300): RecordRow[] {
  if (levelOf(user, "records") < 1 || !kinds[kind]) return [];
  const v = visible(user);
  return all<Raw>(`SELECT r.id, r.kind, r.title, r.data, d.name AS department, r.department_id AS departmentId, r.by, r.by_id AS byId, r.at, r.updated_at AS updated FROM records r LEFT JOIN departments d ON d.id = r.department_id WHERE r.kind = ? AND ${v.sql} ORDER BY r.id DESC LIMIT ?`, kind, ...v.args, limit).map(parse);
}
const parse = (r: Raw): RecordRow => ({ ...r, data: JSON.parse(r.data) });

/** For the start page: pinned announcements first, then the newest */
export function announcements(user: User, limit = 5): RecordRow[] {
  if (levelOf(user, "records") < 1) return [];
  const v = visible(user);
  return all<Raw>(`SELECT r.id, r.kind, r.title, r.data, d.name AS department, r.department_id AS departmentId, r.by, r.by_id AS byId, r.at, r.updated_at AS updated FROM records r LEFT JOIN departments d ON d.id = r.department_id WHERE r.kind = 'announcement' AND ${v.sql} ORDER BY json_extract(r.data, '$.pinned') = 'Yes' DESC, r.at DESC LIMIT ?`, ...v.args, limit).map(parse);
}

export function saveRecord(user: User, kind: string, id: number | null, input: { title: string; data: Record<string, unknown> }): number {
  const def = kinds[kind];
  if (!def) throw new Problem("Unknown kind.");
  if (levelOf(user, "records") < 1) throw new Problem("Your role does not allow this.");
  const title = clean(input.title, def.titleLabel, 160);
  if (title.length < 2) throw new Problem(`Write the ${def.titleLabel.toLowerCase()}.`);
  const data: Record<string, string> = {};
  for (const f of def.fields) {
    const value = clean(input.data?.[f.key], f.label, f.kind === "long" ? 4000 : 200);
    if (f.required && !value) throw new Problem(`Write “${f.label}”.`);
    if (value && f.kind === "date" && (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value)))) throw new Problem(`Choose a date for “${f.label}”.`);
    if (value && f.kind === "choice" && !f.options?.includes(value)) throw new Problem(`Choose “${f.label}” from the list.`);
    data[f.key] = value;
  }
  // Announcements for everyone belong to no department; only level 2 and up can post them
  const everyone = kind === "announcement" && data.audience === "Everyone";
  if (everyone && levelOf(user, "records") < 2) throw new Problem("Only people who see every department can post for everyone.");
  const department = everyone ? null : user.department;
  if (department === null && !everyone) throw new Problem("You are not in a department yet. Ask an admin to choose one for you under People.");
  const now = Date.now();
  if (id === null) {
    const made = Number(run("INSERT INTO records (kind, title, data, department_id, by, by_id, at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", kind, title, JSON.stringify(data), department, user.name, user.id, now, now).lastInsertRowid);
    log(user.name, `Added ${def.label.toLowerCase()} “${title}”`);
    return made;
  }
  const found = one<{ department_id: number | null }>("SELECT department_id FROM records WHERE id = ? AND kind = ?", id, kind);
  if (!found) throw new Problem("This was not found.");
  if (levelOf(user, "records") < 2 && found.department_id !== user.department) throw new Problem("Only people who see every department can change this.");
  run("UPDATE records SET title = ?, data = ?, department_id = ?, updated_at = ? WHERE id = ?", title, JSON.stringify(data), everyone ? null : (found.department_id ?? user.department), now, id);
  log(user.name, `Changed ${def.label.toLowerCase()} “${title}”`);
  return id;
}

export function removeRecord(user: User, kind: string, id: number) {
  if (levelOf(user, "records") < 3) throw new Problem("Your role does not allow this.");
  const found = one<{ title: string }>("SELECT title FROM records WHERE id = ? AND kind = ?", id, kind);
  if (!found) throw new Problem("This was not found.");
  run("DELETE FROM records WHERE id = ?", id);
  log(user.name, `Removed ${kinds[kind].label.toLowerCase()} “${found.title}”`);
}
