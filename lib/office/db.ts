import "server-only";
import { addColumn, openDb } from "@/lib/cms/db";

/** Company records. A separate file from the website, so the two never mix. */
export const { db, all, one, run, together } = openDb("office.db", (open) => {
  open.exec(`
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at INTEGER NOT NULL, updated_by TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS departments (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE, code TEXT NOT NULL UNIQUE COLLATE NOCASE, active INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS reference_types (code TEXT PRIMARY KEY COLLATE NOCASE, name TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS reference_numbers (id INTEGER PRIMARY KEY, number TEXT NOT NULL UNIQUE COLLATE NOCASE, department_id INTEGER NOT NULL REFERENCES departments(id), type TEXT NOT NULL REFERENCES reference_types(code) ON UPDATE CASCADE, year INTEGER NOT NULL, count INTEGER NOT NULL, date TEXT NOT NULL, title TEXT NOT NULL, recipient TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '', cancelled TEXT, by TEXT NOT NULL, by_id INTEGER NOT NULL, at INTEGER NOT NULL, UNIQUE (department_id, type, year, count));
CREATE TABLE IF NOT EXISTS letters (reference_id INTEGER PRIMARY KEY REFERENCES reference_numbers(id), template TEXT NOT NULL, fields TEXT NOT NULL DEFAULT '{}', by TEXT NOT NULL, by_id INTEGER NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS clients (id INTEGER PRIMARY KEY, name TEXT NOT NULL, contact TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL DEFAULT '', address TEXT NOT NULL DEFAULT '', pan TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '', department_id INTEGER NOT NULL REFERENCES departments(id), by TEXT NOT NULL, by_id INTEGER NOT NULL, at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS projects (id INTEGER PRIMARY KEY, client_id INTEGER NOT NULL REFERENCES clients(id), department_id INTEGER NOT NULL REFERENCES departments(id), name TEXT NOT NULL, status TEXT NOT NULL, start TEXT NOT NULL DEFAULT '', due TEXT NOT NULL DEFAULT '', lead TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '', by TEXT NOT NULL, by_id INTEGER NOT NULL, at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS invoices (reference_id INTEGER PRIMARY KEY REFERENCES reference_numbers(id), client_id INTEGER NOT NULL REFERENCES clients(id), due TEXT NOT NULL DEFAULT '', lines TEXT NOT NULL, subtotal INTEGER NOT NULL, vat INTEGER NOT NULL, total INTEGER NOT NULL, vat_on INTEGER NOT NULL, by TEXT NOT NULL, by_id INTEGER NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS vendors (id INTEGER PRIMARY KEY, name TEXT NOT NULL, contact TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL DEFAULT '', address TEXT NOT NULL DEFAULT '', pan TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '', by TEXT NOT NULL, by_id INTEGER NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS bills (id INTEGER PRIMARY KEY, vendor_id INTEGER NOT NULL REFERENCES vendors(id), department_id INTEGER NOT NULL REFERENCES departments(id), date TEXT NOT NULL, due TEXT NOT NULL DEFAULT '', bill_no TEXT NOT NULL DEFAULT '', description TEXT NOT NULL, amount INTEGER NOT NULL, vat INTEGER NOT NULL DEFAULT 0, by TEXT NOT NULL, by_id INTEGER NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS payments (id INTEGER PRIMARY KEY, direction TEXT NOT NULL, invoice_ref INTEGER REFERENCES invoices(reference_id), bill_id INTEGER REFERENCES bills(id), amount INTEGER NOT NULL, paid_on TEXT NOT NULL, method TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '', by TEXT NOT NULL, by_id INTEGER NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS records (id INTEGER PRIMARY KEY, kind TEXT NOT NULL, title TEXT NOT NULL, data TEXT NOT NULL DEFAULT '{}', department_id INTEGER REFERENCES departments(id), by TEXT NOT NULL, by_id INTEGER NOT NULL, at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS records_kind ON records (kind, department_id);
CREATE TABLE IF NOT EXISTS portal_accounts (id INTEGER PRIMARY KEY, client_id INTEGER NOT NULL REFERENCES clients(id), email TEXT NOT NULL UNIQUE COLLATE NOCASE, password TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, last_in INTEGER, by TEXT NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS portal_sessions (token TEXT PRIMARY KEY, account_id INTEGER NOT NULL REFERENCES portal_accounts(id) ON DELETE CASCADE, until INTEGER NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS downloads (id INTEGER PRIMARY KEY, title TEXT NOT NULL, category TEXT NOT NULL, about TEXT NOT NULL DEFAULT '', departments TEXT NOT NULL DEFAULT '[]', share TEXT UNIQUE, count INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL, updated_by TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS files (id TEXT PRIMARY KEY, download_id INTEGER REFERENCES downloads(id) ON DELETE CASCADE, version INTEGER, name TEXT NOT NULL, size INTEGER NOT NULL, by TEXT NOT NULL, by_id INTEGER NOT NULL, at INTEGER NOT NULL, UNIQUE (download_id, version));
CREATE TABLE IF NOT EXISTS staff (user_id INTEGER PRIMARY KEY, position TEXT NOT NULL DEFAULT '', kind TEXT NOT NULL DEFAULT 'Full-time', phone TEXT NOT NULL DEFAULT '', emergency TEXT NOT NULL DEFAULT '', joined TEXT NOT NULL DEFAULT '', checks_in INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS attendance (user_id INTEGER NOT NULL, day TEXT NOT NULL, came TEXT NOT NULL, went TEXT, place TEXT NOT NULL, changed TEXT, PRIMARY KEY (user_id, day));
CREATE TABLE IF NOT EXISTS leave_kinds (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE, days REAL, paid INTEGER NOT NULL DEFAULT 1, home INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS leave_days (user_id INTEGER NOT NULL, kind_id INTEGER NOT NULL REFERENCES leave_kinds(id), days REAL NOT NULL, PRIMARY KEY (user_id, kind_id));
CREATE TABLE IF NOT EXISTS leaves (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, kind_id INTEGER NOT NULL REFERENCES leave_kinds(id), first TEXT NOT NULL, last TEXT NOT NULL, half INTEGER NOT NULL DEFAULT 0, days REAL NOT NULL, reason TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'waiting', by TEXT, answer TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL, decided_at INTEGER);
CREATE INDEX IF NOT EXISTS leaves_user ON leaves (user_id, first);
CREATE TABLE IF NOT EXISTS holidays (day TEXT PRIMARY KEY, name TEXT NOT NULL);
`);
  open.exec(`
CREATE TABLE IF NOT EXISTS pay_details (user_id INTEGER PRIMARY KEY, number TEXT NOT NULL UNIQUE, pan TEXT NOT NULL DEFAULT '', ssf TEXT NOT NULL DEFAULT '', bank TEXT NOT NULL DEFAULT '', account TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS salaries (user_id INTEGER NOT NULL, since TEXT NOT NULL, basic INTEGER NOT NULL, allowances TEXT NOT NULL DEFAULT '[]', ssf INTEGER NOT NULL DEFAULT 0, tax TEXT NOT NULL DEFAULT 'auto', by TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (user_id, since));
CREATE TABLE IF NOT EXISTS pay_months (month TEXT PRIMARY KEY, state TEXT NOT NULL, by TEXT NOT NULL, at INTEGER NOT NULL, paid_on TEXT);
CREATE TABLE IF NOT EXISTS pay_slips (user_id INTEGER NOT NULL, month TEXT NOT NULL, input TEXT NOT NULL DEFAULT '{}', final TEXT, PRIMARY KEY (user_id, month));
CREATE TABLE IF NOT EXISTS advances (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, day TEXT NOT NULL, amount INTEGER NOT NULL, monthly INTEGER NOT NULL, note TEXT NOT NULL DEFAULT '', by TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS advance_payments (advance_id INTEGER NOT NULL REFERENCES advances(id), month TEXT NOT NULL, amount INTEGER NOT NULL, PRIMARY KEY (advance_id, month));
`);
  addColumn(open, "staff", "left_on", "TEXT NOT NULL DEFAULT ''");
  addColumn(open, "departments", "head_id", "INTEGER");
  // Kept on every start, so databases from earlier versions get the newer kinds of paper too
  open.exec("INSERT OR IGNORE INTO reference_types (code, name) VALUES ('OFF', 'Offer letter'), ('EXP', 'Experience letter'), ('CON', 'Contract'), ('LET', 'Letter'), ('INV', 'Invoice');");
  const { user_version } = open.prepare("PRAGMA user_version").get() as { user_version: number };
  if (user_version < 1) {
    open.exec(`
INSERT OR IGNORE INTO departments (name, code) VALUES ('Business Development', 'BS'), ('Brand Development', 'BrD');
INSERT OR IGNORE INTO reference_types (code, name) VALUES ('DOC', 'Document');
INSERT OR IGNORE INTO reference_types (code, name) VALUES ('OFF', 'Offer letter'), ('EXP', 'Experience letter'), ('CON', 'Contract'), ('LET', 'Letter'), ('INV', 'Invoice');
PRAGMA user_version = 1;`);
  }
  if (user_version < 2) {
    // No number of days yet: the company chooses them under Work rules
    open.exec(`
INSERT OR IGNORE INTO leave_kinds (name, paid, home) VALUES ('Sick leave', 1, 0), ('Casual leave', 1, 0), ('Annual leave', 1, 0), ('Unpaid leave', 0, 0), ('Work from home', 1, 1);
PRAGMA user_version = 2;`);
    // Days before today were not counted, so nobody is absent on them
    open.prepare("INSERT OR IGNORE INTO settings (key, data, updated_at, updated_by) VALUES ('hours', ?, ?, 'Start')").run(JSON.stringify({ since: new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kathmandu" }) }), Date.now());
  }
});
