import "server-only";
import { levelOf, type User } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { log } from "@/lib/cms/db";
import { all, one, run } from "./db";

export const statuses = ["Not started", "Running", "Waiting for client", "On hold", "Done"] as const;
export type Client = { id: number; name: string; contact: string; email: string; phone: string; address: string; pan: string; notes: string; department: string; departmentId: number; projects: number; by: string; byId: number };
export type Project = { id: number; name: string; client: string; clientId: number; department: string; departmentId: number; status: string; start: string; due: string; lead: string; notes: string; by: string; byId: number };
export type ClientInput = { name: string; contact: string; email: string; phone: string; address: string; pan: string; notes: string; department?: number };
export type ProjectInput = { name: string; client: number; status: string; start: string; due: string; lead: string; notes: string };

const plain = (value: unknown, label: string, max: number) => {
  const clean = String(value ?? "").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim();
  if (clean.length > max) throw new Problem(`“${label}” is too long.`);
  return clean;
};
const day = (value: string, label: string) => {
  if (!value) return "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) throw new Problem(`Choose a date for “${label}”.`);
  return value;
};

/** Staff see and change their own department. Level 2 and up see every department. */
const canSee = (user: User, department: number) => levelOf(user, "work") >= 2 || user.department === department;
const canChange = (user: User) => levelOf(user, "work") >= 1;

const clientSelect = "SELECT c.id, c.name, c.contact, c.email, c.phone, c.address, c.pan, c.notes, d.name AS department, c.department_id AS departmentId, (SELECT COUNT(*) FROM projects p WHERE p.client_id = c.id) AS projects, c.by, c.by_id AS byId FROM clients c JOIN departments d ON d.id = c.department_id";
const projectSelect = "SELECT p.id, p.name, c.name AS client, p.client_id AS clientId, d.name AS department, p.department_id AS departmentId, p.status, p.start, p.due, p.lead, p.notes, p.by, p.by_id AS byId FROM projects p JOIN clients c ON c.id = p.client_id JOIN departments d ON d.id = p.department_id";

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
  if (one("SELECT 1 FROM invoices WHERE client_id = ? LIMIT 1", id)) throw new Problem("This client has invoices, so it stays on record.");
  if (one("SELECT 1 FROM portal_accounts WHERE client_id = ? LIMIT 1", id)) throw new Problem("This client has a portal login. Turn it off first; the client stays on record.");
  run("DELETE FROM clients WHERE id = ?", id);
  log(user.name, `Removed the client ${found.name}`);
}

export function listProjects(user: User, filter: { client?: number } = {}): Project[] {
  if (levelOf(user, "work") < 1) return [];
  const scope = levelOf(user, "work") >= 2 ? "" : " AND p.department_id = ?";
  const args: (number | string)[] = levelOf(user, "work") >= 2 ? [] : [user.department ?? -1];
  const client = filter.client ? " AND p.client_id = ?" : "";
  if (filter.client) args.push(filter.client);
  return all<Project>(`${projectSelect} WHERE 1 = 1${scope}${client} ORDER BY p.status = 'Done', p.due = '', p.due, p.name COLLATE NOCASE`, ...args);
}
export function getProject(user: User, id: number): Project | null {
  const row = one<Project>(`${projectSelect} WHERE p.id = ?`, id);
  return row && canSee(user, row.departmentId) ? row : null;
}

export function saveProject(user: User, id: number | null, input: ProjectInput): number {
  if (!canChange(user)) throw new Problem("Your role does not allow this.");
  const name = plain(input.name, "Name of the project", 160);
  if (name.length < 2) throw new Problem("Write the name of the project.");
  const client = getClient(user, Number(input.client));
  if (!client) throw new Problem("Choose a client.");
  const status = String(input.status);
  if (!(statuses as readonly string[]).includes(status)) throw new Problem("Choose a status.");
  const start = day(input.start, "Start");
  const due = day(input.due, "Due");
  if (start && due && due < start) throw new Problem("The due date is before the start date.");
  const values = { name, status, start, due, lead: plain(input.lead, "Project lead", 120), notes: plain(input.notes, "Notes", 2000) };
  if (id === null) {
    // A project belongs to the department of its client
    const made = Number(run("INSERT INTO projects (client_id, department_id, name, status, start, due, lead, notes, by, by_id, at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", client.id, client.departmentId, values.name, values.status, values.start, values.due, values.lead, values.notes, user.name, user.id, Date.now(), Date.now()).lastInsertRowid);
    log(user.name, `Added the project ${values.name} for ${client.name}`);
    return made;
  }
  const found = getProject(user, id);
  if (!found) throw new Problem("This project was not found.");
  run("UPDATE projects SET client_id = ?, department_id = ?, name = ?, status = ?, start = ?, due = ?, lead = ?, notes = ?, updated_at = ? WHERE id = ?", client.id, client.departmentId, values.name, values.status, values.start, values.due, values.lead, values.notes, Date.now(), id);
  log(user.name, found.status !== values.status ? `Project ${values.name}: ${found.status} → ${values.status}` : `Changed the project ${values.name}`);
  return id;
}

export function removeProject(user: User, id: number) {
  if (levelOf(user, "work") < 3) throw new Problem("Your role does not allow this.");
  const found = getProject(user, id);
  if (!found) throw new Problem("This project was not found.");
  run("DELETE FROM projects WHERE id = ?", id);
  log(user.name, `Removed the project ${found.name}`);
}

/** For the invoice form: clients of the user's own department, for anyone who can make invoices */
export function clientOptions(user: User): { id: number; name: string }[] {
  if (levelOf(user, "money") < 1 || user.department === null) return [];
  return all<{ id: number; name: string }>("SELECT id, name FROM clients WHERE department_id = ? ORDER BY name COLLATE NOCASE", user.department);
}
