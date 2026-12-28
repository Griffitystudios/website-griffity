import "server-only";
import { all, one } from "@/lib/office/db";

// What a client may see: their own projects (not the internal notes) and their own invoices that are not cancelled.
export type PortalProject = { name: string; status: string; start: string; due: string };
export type PortalInvoice = { id: number; number: string; date: string; due: string; total: number; paid: number; vatOn: number };
export type PortalInvoiceFull = PortalInvoice & { lines: { description: string; qty: number; rate: number; amount: number }[]; subtotal: number; vat: number; client: string; contact: string; address: string; pan: string };

const invoices = `SELECT r.id, r.number, r.date, i.due, i.lines, i.subtotal, i.vat, i.total, i.vat_on AS vatOn, c.name AS client, c.contact, c.address, c.pan, COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.direction = 'in' AND p.invoice_ref = r.id), 0) AS paid FROM invoices i JOIN reference_numbers r ON r.id = i.reference_id JOIN clients c ON c.id = i.client_id WHERE i.client_id = ? AND r.cancelled IS NULL`;

export function portalProjects(clientId: number) {
  return all<PortalProject>("SELECT name, status, start, due FROM projects WHERE client_id = ? ORDER BY status = 'Done', due = '', due, id", clientId);
}

export function portalInvoices(clientId: number) {
  return all<PortalInvoice>(`${invoices} ORDER BY r.date DESC, r.id DESC`, clientId);
}

export function portalInvoice(clientId: number, id: number): PortalInvoiceFull | null {
  const row = one<PortalInvoice & { lines: string; subtotal: number; vat: number; client: string; contact: string; address: string; pan: string }>(`${invoices} AND r.id = ?`, clientId, id);
  return row ? { ...row, lines: JSON.parse(row.lines) } : null;
}
