import "server-only";
import { all, one } from "@/lib/office/db";
import { getHistory, listMilestones, projectComments, projectFiles } from "@/lib/office/projects";

// What a client may see: their own projects (not the internal notes) and their own invoices that are not cancelled.
export type PortalInvoice = { id: number; number: string; date: string; due: string; total: number; paid: number; vatOn: number; currency: string; off: string };
export type PortalInvoiceFull = PortalInvoice & { lines: { description: string; qty: number; rate: number; amount: number; detail?: string }[]; subtotal: number; discount: number; vat: number; by: string; bank: string; client: string; contact: string; address: string; pan: string };

const invoices = `SELECT r.id, r.number, r.date, i.due, i.lines, i.subtotal, i.discount, i.vat, i.total, i.vat_on AS vatOn, i.by, i.bank, i.currency, i.off, c.name AS client, c.contact, c.address, c.pan, COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.direction = 'in' AND p.invoice_ref = r.id), 0) AS paid FROM invoices i JOIN reference_numbers r ON r.id = i.reference_id JOIN clients c ON c.id = i.client_id WHERE i.client_id = ? AND r.cancelled IS NULL`;

export type PortalProject = { id: number; name: string; about: string; status: string; start: string; due: string; tasks: number; done: number; waiting: number };
const projects = `SELECT p.id, p.name, p.about, p.status, p.start, p.due, (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id) AS tasks, (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.state = 'done') AS done, (SELECT COUNT(*) FROM milestones m WHERE m.project_id = p.id AND m.shared = 1 AND m.answer = 'asked') AS waiting FROM projects p WHERE p.client_id = ? AND p.shared = 1`;
export const portalProjects = (clientId: number) => all<PortalProject>(`${projects} ORDER BY p.status = 'Done', p.due = '', p.due, p.id`, clientId);
/** Everything a client can follow. Nothing here is shown unless someone in the office marked it as shared. */
export function portalProject(clientId: number, id: number) {
  const project = one<PortalProject>(`${projects} AND p.id = ?`, clientId, id);
  if (!project) return null;
  return {
    project,
    milestones: listMilestones(id, true).map(({ id, title, about, due, done, answer, note, answerAt, tasks, finished, late }) => ({ id, title, about, due, done, answer, note, answerAt, tasks, finished, late })),
    tasks: all<{ id: number; title: string; state: string; due: string }>("SELECT id, title, state, due FROM tasks WHERE project_id = ? AND shared = 1 ORDER BY state = 'done', due = '', due, id", id),
    files: projectFiles(id, true).map(({ id, name, size, at }) => ({ id, name, size, at })),
    comments: projectComments(id, true).map(({ id, text, client, by, at }) => ({ id, text, client, by, at })),
    history: getHistory(id, true, 30),
  };
}
export const portalFile = (clientId: number, id: number) => one<{ id: string; name: string }>("SELECT x.id, x.name FROM project_files f JOIN files x ON x.id = f.file_id JOIN projects p ON p.id = f.project_id WHERE f.id = ? AND f.shared = 1 AND p.shared = 1 AND p.client_id = ?", id, clientId) ?? null;

export function portalInvoices(clientId: number) {
  return all<PortalInvoice>(`${invoices} ORDER BY r.date DESC, r.id DESC`, clientId);
}

export function portalInvoice(clientId: number, id: number): PortalInvoiceFull | null {
  const row = one<PortalInvoice & { lines: string; subtotal: number; discount: number; vat: number; by: string; bank: string; client: string; contact: string; address: string; pan: string }>(`${invoices} AND r.id = ?`, clientId, id);
  return row ? { ...row, lines: JSON.parse(row.lines) } : null;
}
