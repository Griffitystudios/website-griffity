import "server-only";
import { randomInt } from "node:crypto";
import { addColumn, openDb } from "@/lib/cms/db";
import { newCode } from "./code";
import { emptyBody } from "./doc-words";
import { letterFrom } from "./old-letters";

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
  // Projects: people, tasks, milestones, files, comments and history
  open.exec(`
CREATE TABLE IF NOT EXISTS project_members (project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE, user_id INTEGER NOT NULL, PRIMARY KEY (project_id, user_id));
CREATE TABLE IF NOT EXISTS milestones (id INTEGER PRIMARY KEY, project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE, title TEXT NOT NULL, about TEXT NOT NULL DEFAULT '', due TEXT NOT NULL DEFAULT '', shared INTEGER NOT NULL DEFAULT 1, done INTEGER NOT NULL DEFAULT 0, answer TEXT NOT NULL DEFAULT '', answer_note TEXT NOT NULL DEFAULT '', answer_by TEXT, answer_at INTEGER, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS tasks (id INTEGER PRIMARY KEY, project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE, milestone_id INTEGER REFERENCES milestones(id) ON DELETE SET NULL, title TEXT NOT NULL, about TEXT NOT NULL DEFAULT '', state TEXT NOT NULL DEFAULT 'todo', priority INTEGER NOT NULL DEFAULT 2, due TEXT NOT NULL DEFAULT '', assignee_id INTEGER, shared INTEGER NOT NULL DEFAULT 0, by TEXT NOT NULL, by_id INTEGER NOT NULL, at INTEGER NOT NULL, updated_at INTEGER NOT NULL, done_at INTEGER);
CREATE INDEX IF NOT EXISTS tasks_project ON tasks (project_id);
CREATE INDEX IF NOT EXISTS tasks_assignee ON tasks (assignee_id, state);
CREATE TABLE IF NOT EXISTS task_checks (id INTEGER PRIMARY KEY, task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE, text TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS comments (id INTEGER PRIMARY KEY, project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE, task_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE, text TEXT NOT NULL, shared INTEGER NOT NULL DEFAULT 0, client INTEGER NOT NULL DEFAULT 0, by TEXT NOT NULL, by_id INTEGER, at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS comments_project ON comments (project_id);
CREATE TABLE IF NOT EXISTS project_files (id INTEGER PRIMARY KEY, project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE, task_id INTEGER REFERENCES tasks(id) ON DELETE SET NULL, file_id TEXT NOT NULL UNIQUE REFERENCES files(id), shared INTEGER NOT NULL DEFAULT 0, by TEXT NOT NULL, by_id INTEGER NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS history (id INTEGER PRIMARY KEY, project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE, text TEXT NOT NULL, shared INTEGER NOT NULL DEFAULT 0, by TEXT NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS notices (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, text TEXT NOT NULL, href TEXT NOT NULL, seen INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS notices_user ON notices (user_id, seen);
CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY, title TEXT NOT NULL, day TEXT NOT NULL, start TEXT NOT NULL DEFAULT '', finish TEXT NOT NULL DEFAULT '', place TEXT NOT NULL DEFAULT '', about TEXT NOT NULL DEFAULT '', decided TEXT NOT NULL DEFAULT '', project_id INTEGER REFERENCES projects(id) ON DELETE SET NULL, department_id INTEGER, by TEXT NOT NULL, by_id INTEGER NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS event_people (event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE, user_id INTEGER NOT NULL, answer TEXT NOT NULL DEFAULT '', PRIMARY KEY (event_id, user_id));
CREATE TABLE IF NOT EXISTS google_links (user_id INTEGER PRIMARY KEY, email TEXT NOT NULL DEFAULT '', token TEXT NOT NULL, calendar TEXT NOT NULL DEFAULT '', problem TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL, synced_at INTEGER);
CREATE TABLE IF NOT EXISTS google_items (user_id INTEGER NOT NULL REFERENCES google_links(user_id) ON DELETE CASCADE, key TEXT NOT NULL, google_id TEXT NOT NULL, mark TEXT NOT NULL, PRIMARY KEY (user_id, key));
CREATE TABLE IF NOT EXISTS phones (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, credential TEXT NOT NULL UNIQUE, public_key TEXT NOT NULL, counter INTEGER NOT NULL DEFAULT 0, name TEXT NOT NULL, device TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'waiting', answered_by TEXT, at INTEGER NOT NULL, used_at INTEGER);
CREATE TABLE IF NOT EXISTS scans (id TEXT PRIMARY KEY, kind TEXT NOT NULL, user_id INTEGER, until INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0, note TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS machines (serial TEXT PRIMARY KEY, name TEXT NOT NULL DEFAULT '', state TEXT NOT NULL DEFAULT 'waiting', seen_at INTEGER NOT NULL, address TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS machine_people (pin TEXT PRIMARY KEY, user_id INTEGER NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS punches (serial TEXT NOT NULL, pin TEXT NOT NULL, day TEXT NOT NULL, time TEXT NOT NULL, PRIMARY KEY (serial, pin, day, time));
`);
  addColumn(open, "projects", "lead_id", "INTEGER");
  addColumn(open, "projects", "about", "TEXT NOT NULL DEFAULT ''"); // what the client reads
  addColumn(open, "projects", "shared", "INTEGER NOT NULL DEFAULT 1");
  addColumn(open, "attendance", "how", "TEXT NOT NULL DEFAULT ''"); // door, home, machine, or empty for the plain button
  addColumn(open, "attendance", "note", "TEXT NOT NULL DEFAULT ''");
  addColumn(open, "staff", "left_on", "TEXT NOT NULL DEFAULT ''");
  addColumn(open, "staff", "birthday", "TEXT NOT NULL DEFAULT ''"); // month and day only, 06-20
  addColumn(open, "departments", "head_id", "INTEGER");
  // Kept on every start, so databases from earlier versions get the newer kinds of paper too
  open.exec("INSERT OR IGNORE INTO reference_types (code, name) VALUES ('OFF', 'Offer letter'), ('EXP', 'Experience letter'), ('CON', 'Contract'), ('LET', 'Letter'), ('INV', 'Invoice'), ('QUO', 'Quotation'), ('REC', 'Receipt');");
  addColumn(open, "invoices", "discount", "INTEGER NOT NULL DEFAULT 0");
  addColumn(open, "invoices", "quote_id", "INTEGER"); // the quotation it was made from
  addColumn(open, "payments", "receipt_id", "INTEGER"); // its number in the register
  open.exec("CREATE TABLE IF NOT EXISTS quotes (reference_id INTEGER PRIMARY KEY REFERENCES reference_numbers(id), client_id INTEGER NOT NULL REFERENCES clients(id), until TEXT NOT NULL DEFAULT '', lines TEXT NOT NULL, discount INTEGER NOT NULL DEFAULT 0, subtotal INTEGER NOT NULL, vat INTEGER NOT NULL, total INTEGER NOT NULL, vat_on INTEGER NOT NULL, plan TEXT NOT NULL DEFAULT '[]', notes TEXT NOT NULL DEFAULT '', answer TEXT NOT NULL DEFAULT '', by TEXT NOT NULL, by_id INTEGER NOT NULL, at INTEGER NOT NULL);");
  // Bank accounts, the addresses mail goes out from, everything that was sent, and private links to papers
  open.exec(`
CREATE TABLE IF NOT EXISTS banks (id INTEGER PRIMARY KEY, holder TEXT NOT NULL, account TEXT NOT NULL, bank TEXT NOT NULL, branch TEXT NOT NULL DEFAULT '', place TEXT NOT NULL DEFAULT '', swift TEXT NOT NULL DEFAULT '', swift_long TEXT NOT NULL DEFAULT '', active INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS senders (id INTEGER PRIMARY KEY, address TEXT NOT NULL UNIQUE COLLATE NOCASE, kind TEXT NOT NULL, owner_id INTEGER, mailbox TEXT NOT NULL DEFAULT '', password TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS mails (id INTEGER PRIMARY KEY, key TEXT NOT NULL UNIQUE, invoice_ref INTEGER NOT NULL, payment_id INTEGER, way TEXT NOT NULL, sender_id INTEGER, sender TEXT NOT NULL DEFAULT '', recipient TEXT NOT NULL, subject TEXT NOT NULL DEFAULT '', body TEXT NOT NULL, state TEXT NOT NULL, problem TEXT NOT NULL DEFAULT '', by TEXT NOT NULL, by_id INTEGER NOT NULL, at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS mails_invoice ON mails (invoice_ref);
CREATE TABLE IF NOT EXISTS paper_links (token TEXT PRIMARY KEY, invoice_ref INTEGER NOT NULL, until INTEGER NOT NULL);
`);
  addColumn(open, "invoices", "bank", "TEXT NOT NULL DEFAULT ''"); // the account as it was when it was chosen
  // Older invoices that are asked for again on a newer one. Only the link is kept: what is still open is counted each time.
  open.exec("CREATE TABLE IF NOT EXISTS invoice_dues (invoice_ref INTEGER NOT NULL REFERENCES invoices(reference_id), old_ref INTEGER NOT NULL REFERENCES invoices(reference_id), PRIMARY KEY (invoice_ref, old_ref));");
  // Signatures belong to one person. A changed one stays while a paper was signed with it. Every paper has a code that shows it is real.
  open.exec(`
CREATE TABLE IF NOT EXISTS signatures (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, picture BLOB NOT NULL, width INTEGER NOT NULL, height INTEGER NOT NULL, current INTEGER NOT NULL DEFAULT 1, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS signed (reference_id INTEGER PRIMARY KEY REFERENCES reference_numbers(id), signature_id INTEGER NOT NULL REFERENCES signatures(id), name TEXT NOT NULL, by_id INTEGER NOT NULL, day TEXT NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS checks (reference_id INTEGER PRIMARY KEY REFERENCES reference_numbers(id), code TEXT NOT NULL UNIQUE);
`);
  // Letters, minutes and board papers. A draft has no number. Every version is a row of its own; they share the number of the first one.
  open.exec(`
CREATE TABLE IF NOT EXISTS docs (id INTEGER PRIMARY KEY, kind TEXT NOT NULL, root_id INTEGER, version INTEGER NOT NULL DEFAULT 1, state TEXT NOT NULL DEFAULT 'draft', reference_id INTEGER REFERENCES reference_numbers(id), type TEXT NOT NULL, title TEXT NOT NULL DEFAULT '', day TEXT NOT NULL, style TEXT NOT NULL DEFAULT 'both+day', html TEXT NOT NULL DEFAULT '', body TEXT NOT NULL DEFAULT '{}', code TEXT UNIQUE, department_id INTEGER, client_id INTEGER REFERENCES clients(id) ON DELETE SET NULL, event_id INTEGER REFERENCES events(id) ON DELETE SET NULL, shared_at INTEGER, answer TEXT NOT NULL DEFAULT '', answer_note TEXT NOT NULL DEFAULT '', answer_at INTEGER, by TEXT NOT NULL, by_id INTEGER NOT NULL, at INTEGER NOT NULL, updated_at INTEGER NOT NULL, done_at INTEGER);
CREATE INDEX IF NOT EXISTS docs_kind ON docs (kind, root_id);
CREATE TABLE IF NOT EXISTS doc_signs (doc_id INTEGER NOT NULL REFERENCES docs(id) ON DELETE CASCADE, user_id INTEGER NOT NULL, signature_id INTEGER NOT NULL REFERENCES signatures(id), name TEXT NOT NULL, day TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (doc_id, user_id));
CREATE TABLE IF NOT EXISTS doc_files (id INTEGER PRIMARY KEY, doc_id INTEGER NOT NULL REFERENCES docs(id) ON DELETE CASCADE, file_id TEXT NOT NULL, name TEXT NOT NULL, size INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS doc_links (token TEXT PRIMARY KEY, doc_id INTEGER NOT NULL REFERENCES docs(id) ON DELETE CASCADE, until INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS doc_sends (id INTEGER PRIMARY KEY, doc_id INTEGER NOT NULL REFERENCES docs(id) ON DELETE CASCADE, way TEXT NOT NULL, recipient TEXT NOT NULL DEFAULT '', by TEXT NOT NULL, by_id INTEGER NOT NULL, at INTEGER NOT NULL);
`);
  // QR codes for files that were made somewhere else, like a certificate from a design program
  open.exec("CREATE TABLE IF NOT EXISTS inbox (id INTEGER PRIMARY KEY, kind TEXT NOT NULL, at INTEGER NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '', subject TEXT NOT NULL DEFAULT '', body TEXT NOT NULL DEFAULT '', link TEXT NOT NULL DEFAULT '', state TEXT NOT NULL DEFAULT 'New', note TEXT NOT NULL DEFAULT '', file_id TEXT, file_name TEXT NOT NULL DEFAULT '', mail TEXT NOT NULL DEFAULT 'waiting', client_id INTEGER REFERENCES clients(id) ON DELETE SET NULL, changed TEXT NOT NULL DEFAULT '')");
  open.exec("CREATE TABLE IF NOT EXISTS shelf (id INTEGER PRIMARY KEY, kind TEXT NOT NULL, title TEXT NOT NULL, text TEXT NOT NULL DEFAULT '', url TEXT NOT NULL DEFAULT '', topic TEXT NOT NULL DEFAULT '', by TEXT NOT NULL, by_id INTEGER NOT NULL, at INTEGER NOT NULL, updated_at INTEGER NOT NULL)");
  open.exec("CREATE INDEX IF NOT EXISTS inbox_state ON inbox (kind, state)");
  open.exec("CREATE TABLE IF NOT EXISTS custom_codes (id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE, title TEXT NOT NULL, person TEXT NOT NULL DEFAULT '', day TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', file_id TEXT, file_name TEXT NOT NULL DEFAULT '', look TEXT NOT NULL, shown INTEGER NOT NULL DEFAULT 0, cancelled TEXT, by TEXT NOT NULL, by_id INTEGER NOT NULL, at INTEGER NOT NULL)");
  addColumn(open, "custom_codes", "reference_id", "INTEGER");
  addColumn(open, "custom_codes", "own_number", "INTEGER NOT NULL DEFAULT 0"); // the number was made together with the code
  addColumn(open, "reference_numbers", "style", "TEXT NOT NULL DEFAULT 'en'"); // how its date is written on the paper
  // Emails written in the office. Attachments are in the private folder, and are removed after 90 days.
  open.exec(`
CREATE TABLE IF NOT EXISTS emails (id INTEGER PRIMARY KEY, state TEXT NOT NULL DEFAULT 'draft', sender_id INTEGER, sender TEXT NOT NULL DEFAULT '', shared INTEGER NOT NULL DEFAULT 0, recipients TEXT NOT NULL DEFAULT '', cc TEXT NOT NULL DEFAULT '', own_copy TEXT NOT NULL DEFAULT '', subject TEXT NOT NULL DEFAULT '', html TEXT NOT NULL DEFAULT '', words TEXT NOT NULL DEFAULT '', client_id INTEGER, problem TEXT NOT NULL DEFAULT '', files_gone INTEGER NOT NULL DEFAULT 0, by TEXT NOT NULL, by_id INTEGER NOT NULL, at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS emails_by ON emails (by_id, state, at);
CREATE INDEX IF NOT EXISTS emails_client ON emails (client_id);
CREATE TABLE IF NOT EXISTS email_files (id INTEGER PRIMARY KEY, email_id INTEGER NOT NULL REFERENCES emails(id) ON DELETE CASCADE, file_id TEXT, name TEXT NOT NULL, size INTEGER NOT NULL, inside INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS email_files_email ON email_files (email_id);
CREATE TABLE IF NOT EXISTS email_templates (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE, subject TEXT NOT NULL DEFAULT '', html TEXT NOT NULL, by TEXT NOT NULL, by_id INTEGER NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS email_people (user_id INTEGER PRIMARY KEY, address TEXT NOT NULL DEFAULT '', waiting TEXT NOT NULL DEFAULT '', code TEXT NOT NULL DEFAULT '', until INTEGER NOT NULL DEFAULT 0, tries INTEGER NOT NULL DEFAULT 0);
`);
  addColumn(open, "emails", "doc_id", "INTEGER"); // the letter or minutes this email was made for
  addColumn(open, "senders", "title", "TEXT NOT NULL DEFAULT ''"); // the name in the signature
  addColumn(open, "senders", "phone", "TEXT NOT NULL DEFAULT ''");
  for (const table of ["invoices", "quotes"]) {
    addColumn(open, table, "currency", "TEXT NOT NULL DEFAULT 'NPR'");
    addColumn(open, table, "fx", "REAL NOT NULL DEFAULT 1"); // rupees for one, on the day it was made
    addColumn(open, table, "off", "TEXT NOT NULL DEFAULT ''"); // percent, when the discount was typed as one
  }
  addColumn(open, "payments", "npr", "INTEGER"); // what the bank gave in rupees, for other currencies
  addColumn(open, "clients", "tds", "TEXT NOT NULL DEFAULT ''"); // percent of the last payment
  // `amount` is everything that counts for the invoice. These parts of it never reached the bank.
  addColumn(open, "payments", "tds", "INTEGER NOT NULL DEFAULT 0");
  addColumn(open, "payments", "fee", "INTEGER NOT NULL DEFAULT 0");
  addColumn(open, "payments", "other", "INTEGER NOT NULL DEFAULT 0");
  addColumn(open, "payments", "other_name", "TEXT NOT NULL DEFAULT ''");
  addColumn(open, "payments", "key", "TEXT"); // one press of the button, one payment
  open.exec("CREATE UNIQUE INDEX IF NOT EXISTS payments_key ON payments (key)");
  // Things the company owns, and everything that happened to them. AUTOINCREMENT: the number is on a sticker and is never used again.
  open.exec(`
CREATE TABLE IF NOT EXISTS assets (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL, category TEXT NOT NULL DEFAULT '', serial TEXT NOT NULL DEFAULT '', holder TEXT NOT NULL DEFAULT '', state TEXT NOT NULL DEFAULT 'In store', bought TEXT NOT NULL DEFAULT '', price INTEGER, note TEXT NOT NULL DEFAULT '', department_id INTEGER REFERENCES departments(id), gone INTEGER NOT NULL DEFAULT 0, by TEXT NOT NULL, by_id INTEGER NOT NULL, at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS asset_steps (id INTEGER PRIMARY KEY, asset_id INTEGER NOT NULL REFERENCES assets(id), step TEXT NOT NULL, person TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '', by TEXT NOT NULL, by_id INTEGER NOT NULL, at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS asset_steps_asset ON asset_steps (asset_id);
`);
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
  if (user_version < 3) {
    // Meetings moved from the list of records to the calendar
    for (const r of open.prepare("SELECT * FROM records WHERE kind = 'meeting'").all() as { title: string; data: string; department_id: number | null; by: string; by_id: number; at: number }[]) {
      const d = JSON.parse(r.data) as Record<string, string>;
      const time = /^([01]?\d|2[0-3]):[0-5]\d$/.test(d.time ?? "") ? d.time.padStart(5, "0") : "";
      open.prepare("INSERT INTO events (title, day, start, place, about, decided, department_id, by, by_id, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(r.title, d.date, time, [d.place, time ? "" : d.time].filter(Boolean).join(", "), d.who ? `Who came: ${d.who}` : "", d.notes ?? "", r.department_id, r.by, r.by_id, r.at);
    }
    open.exec("DELETE FROM records WHERE kind = 'meeting'; PRAGMA user_version = 3;");
  }
  if (user_version < 4) {
    // The one bank account from the company details becomes the first in the list
    const row = open.prepare("SELECT data FROM settings WHERE key = 'paper'").get() as { data: string } | undefined;
    const old = row ? (JSON.parse(row.data) as Record<string, string>) : {};
    if (old.account) open.prepare("INSERT INTO banks (holder, account, bank) VALUES (?, ?, ?)").run(old.accountName || old.name || "Griffity Studios Pvt. Ltd.", old.account, old.bank || "Bank");
    const add = open.prepare("INSERT OR IGNORE INTO senders (address, kind) VALUES (?, ?)");
    for (const [name, kind] of [["sales", "shared"], ["business", "shared"], ["brand", "shared"], ["noreply", "receipts"], ["prasiddha", "personal"], ["tarzan", "personal"], ["sujit", "personal"], ["susan", "personal"], ["samrat", "personal"]]) add.run(`${name}@griffitystudios.com`, kind);
    open.exec("PRAGMA user_version = 4;");
  }
  if (user_version < 5) {
    for (const [name, title, phone] of [["sales", "Sales", ""], ["business", "Business Development", ""], ["brand", "Brand Development", ""], ["noreply", "Griffity Studios", ""], ["prasiddha", "Prasiddha Sharma", "+977 9861292675"], ["tarzan", "Tarzan Ghimire", "+977 9810967545"], ["samrat", "Samrat Neupane", "+977 9842750382"], ["sujit", "Sujit Raj Thapa", "+977 9803429572"], ["susan", "Susan Shrestha", "+977 9806701688"]]) open.prepare("UPDATE senders SET title = ?, phone = ? WHERE address = ? AND title = ''").run(title, phone, `${name}@griffitystudios.com`);
    open.exec("PRAGMA user_version = 5;");
  }
  if (user_version < 6) {
    open.exec("INSERT OR IGNORE INTO reference_types (code, name) VALUES ('MIN', 'Minutes'), ('BRD', 'Board meeting')");
    // The full address on every paper, unless someone wrote another one
    const paper = open.prepare("SELECT data FROM settings WHERE key = 'paper'").get() as { data: string } | undefined;
    if (paper) { const p = JSON.parse(paper.data) as { address?: string }; if (p.address === "Mahalaxmisthan, Lalitpur, Nepal") open.prepare("UPDATE settings SET data = ? WHERE key = 'paper'").run(JSON.stringify({ ...p, address: "Shovahiti, Mahalaxmisthan, Lalitpur 44600, Nepal" })); }
    // Letters made with the old form become finished letters with the same words and number
    const letters = open.prepare("SELECT l.template, l.fields, l.by, l.by_id, l.at, r.id, r.type, r.title, r.date, r.recipient, r.department_id, d.name AS department FROM letters l JOIN reference_numbers r ON r.id = l.reference_id JOIN departments d ON d.id = r.department_id").all() as { template: string; fields: string; by: string; by_id: number; at: number; id: number; type: string; title: string; date: string; recipient: string; department_id: number; department: string }[];
    for (const l of letters) {
      const made = letterFrom(l.template, JSON.parse(l.fields), { company: paper ? (JSON.parse(paper.data).name ?? "Griffity Studios Pvt. Ltd.") : "Griffity Studios Pvt. Ltd.", department: l.department, day: l.date });
      if (!made) continue;
      const id = Number(open.prepare("INSERT INTO docs (kind, state, reference_id, type, title, day, style, html, body, code, department_id, by, by_id, at, updated_at, done_at) VALUES ('letter', 'done', ?, ?, ?, ?, 'en', ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(l.id, l.type, l.title, l.date, made.html, JSON.stringify({ ...emptyBody, to: l.recipient, subject: made.title, close: "", signers: [{ user: null, name: "", role: "For Griffity Studios Pvt. Ltd." }, { user: null, name: l.recipient, role: "Received by" }] }), newCode(), l.department_id, l.by, l.by_id, l.at, l.at, l.at).lastInsertRowid);
      open.prepare("UPDATE docs SET root_id = id WHERE id = ?").run(id);
    }
    open.exec("PRAGMA user_version = 6;");
  }
  if (user_version < 7) open.exec("INSERT OR IGNORE INTO reference_types (code, name) VALUES ('SAL', 'Salary certificate'), ('PRO', 'Promotion or new pay'), ('WAR', 'Warning letter'), ('REL', 'Relieving letter'), ('NDA', 'Confidentiality agreement'), ('AGR', 'Client agreement'), ('HAN', 'Project handover'), ('INT', 'Internship certificate'); PRAGMA user_version = 7;");
  if (user_version < 8) {
    // All of it or nothing, so a stop in the middle never makes them twice
    open.exec("BEGIN IMMEDIATE");
    // Assets got their own table, with a number and a code for the sticker. The oldest one gets number 1.
    for (const r of open.prepare("SELECT title, data, department_id, by, by_id, at, updated_at FROM records WHERE kind = 'asset' ORDER BY id").all() as { title: string; data: string; department_id: number | null; by: string; by_id: number; at: number; updated_at: number }[]) {
      const d = JSON.parse(r.data) as Record<string, string>, holder = d.assigned ?? "";
      const code = Array.from({ length: 8 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[randomInt(32)]).join("");
      const id = Number(open.prepare("INSERT INTO assets (code, name, category, serial, holder, state, note, department_id, by, by_id, at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(code, r.title, d.category ?? "", d.serial ?? "", holder, d.status || (holder ? "In use" : "In store"), d.note ?? "", r.department_id, r.by, r.by_id, r.at, r.updated_at).lastInsertRowid);
      const add = open.prepare("INSERT INTO asset_steps (asset_id, step, person, by, by_id, at) VALUES (?, ?, ?, ?, ?, ?)");
      add.run(id, "added", "", r.by, r.by_id, r.at);
      if (holder) add.run(id, "given", holder, r.by, r.by_id, r.updated_at);
    }
    open.exec("DELETE FROM records WHERE kind = 'asset'; PRAGMA user_version = 8; COMMIT;");
  }
});
