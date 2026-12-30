import "server-only";
import { levelOf, type User } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { log } from "@/lib/cms/db";
import { all, one, run } from "./db";

export type Client = { id: number; name: string; contact: string; email: string; phone: string; address: string; pan: string; notes: string; department: string; departmentId: number; projects: number; by: string; byId: number };
export type ClientInput = { name: string; contact: string; email: string; phone: string; address: string; pan: string; notes: string; department?: number };

const plain = (value: unknown, label: string, max: number) => {
  const clean = String(value ?? "").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim();
  if (clean.length > max) throw new Problem(`“${label}” is too long.`);
  return clean;
};
/** Staff see and change their own department. Level 2 and up see every department. */
const canSee = (user: User, department: number) => levelOf(user, "work") >= 2 || user.department === department;
const canChange = (user: User) => levelOf(user, "work") >= 1;

const clientSelect = "SELECT c.id, c.name, c.contact, c.email, c.phone, c.address, c.pan, c.notes, d.name AS department, c.department_id AS departmentId, (SELECT COUNT(*) FROM projects p WHERE p.client_id = c.id) AS projects, c.by, c.by_id AS byId FROM clients c JOIN departments d ON d.id = c.department_id";

export function listClients(user: User): Client[] {
  if (levelOf(user, "work") < 1) return [];
  return levelOf(user, "work") >= 2
    ? all<Client>(`${clientSelect} ORDER BY c.name COLLATE NOCASE`)
    : all<Client>(`${clientSelect} WHERE c.department_id = ? ORDER BY c.name COLLATE NOCASE`, user.department ?? -1);
}
export function getClient(user: User, id: number): Client | null {
  const row = one<Client>(`${clientSelect} WHERE c.id = ?`, id);
  return row && canSee(user, row.departmentId) ? row : null;
}

function clientValues(input: ClientInput) {
  const name = plain(input.name, "Company or person", 160);
  if (name.length < 2) throw new Problem("Write the name of the client.");
  const email = plain(input.email, "Email", 160);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Problem("Check the email address.");
  const pan = plain(input.pan, "PAN", 20);
  if (pan && !/^\d{6,12}$/.test(pan)) throw new Problem("Check the PAN number. It has only digits.");
  return {
    name,
    contact: plain(input.contact, "Contact person", 120),
    email,
    phone: plain(input.phone, "Phone", 60),
    address: plain(input.address, "Address", 300),
    pan,
    notes: plain(input.notes, "Notes", 2000),
  };
}

export function saveClient(user: User, id: number | null, input: ClientInput): number {
  if (!canChange(user)) throw new Problem("Your role does not allow this.");
  const values = clientValues(input);
  if (id === null) {
    const department = levelOf(user, "work") >= 2 && input.department ? Number(input.department) : user.department;
    if (!department || !one("SELECT id FROM departments WHERE id = ? AND active = 1", department)) throw new Problem("Choose a department for the client.");
    const made = Number(run("INSERT INTO clients (name, contact, email, phone, address, pan, notes, department_id, by, by_id, at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", values.name, values.contact, values.email, values.phone, values.address, values.pan, values.notes, department, user.name, user.id, Date.now(), Date.now()).lastInsertRowid);
    log(user.name, `Added the client ${values.name}`);
    return made;
  }
  const found = getClient(user, id);
  if (!found) throw new Problem("This client was not found.");
  run("UPDATE clients SET name = ?, contact = ?, email = ?, phone = ?, address = ?, pan = ?, notes = ?, updated_at = ? WHERE id = ?", values.name, values.contact, values.email, values.phone, values.address, values.pan, values.notes, Date.now(), id);
  log(user.name, `Changed the client ${values.name}`);
  return id;
}

export function removeClient(user: User, id: number) {
  if (levelOf(user, "work") < 3) throw new Problem("Your role does not allow this.");
  const found = getClient(user, id);
  if (!found) throw new Problem("This client was not found.");
  if (found.projects > 0) throw new Problem("This client has projects. Remove them first.");
  if (one("SELECT 1 FROM quotes WHERE client_id = ? LIMIT 1", id)) throw new Problem("This client has quotations, so it stays on record.");
  if (one("SELECT 1 FROM invoices WHERE client_id = ? LIMIT 1", id)) throw new Problem("This client has invoices, so it stays on record.");
  if (one("SELECT 1 FROM portal_accounts WHERE client_id = ? LIMIT 1", id)) throw new Problem("This client has a portal login. Turn it off first; the client stays on record.");
  run("DELETE FROM clients WHERE id = ?", id);
  log(user.name, `Removed the client ${found.name}`);
}

/** `currency` is the one of the last invoice, filled in the next time */
export type ClientOption = { id: number; name: string; currency: string };
const lastCurrency = "COALESCE((SELECT i.currency FROM invoices i WHERE i.client_id = c.id ORDER BY i.reference_id DESC LIMIT 1), 'NPR')";
/** For the invoice form: every client for people who see all departments, otherwise those of the own department */
export function clientOptions(user: User): ClientOption[] {
  if (levelOf(user, "money") >= 2) return all<ClientOption>(`SELECT c.id, c.name, ${lastCurrency} AS currency FROM clients c ORDER BY c.name COLLATE NOCASE`);
  if (levelOf(user, "money") < 1 || user.department === null) return [];
  return all<ClientOption>(`SELECT c.id, c.name, ${lastCurrency} AS currency FROM clients c WHERE c.department_id = ? ORDER BY c.name COLLATE NOCASE`, user.department);
}
