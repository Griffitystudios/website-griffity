import "server-only";
import { openDb } from "@/lib/cms/db";

/** Company records. A separate file from the website, so the two never mix. */
export const { db, all, one, run, together } = openDb("office.db", (open) => {
  open.exec(`
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at INTEGER NOT NULL, updated_by TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS departments (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE, code TEXT NOT NULL UNIQUE COLLATE NOCASE, active INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS reference_types (code TEXT PRIMARY KEY COLLATE NOCASE, name TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS reference_numbers (id INTEGER PRIMARY KEY, number TEXT NOT NULL UNIQUE COLLATE NOCASE, department_id INTEGER NOT NULL REFERENCES departments(id), type TEXT NOT NULL REFERENCES reference_types(code) ON UPDATE CASCADE, year INTEGER NOT NULL, count INTEGER NOT NULL, date TEXT NOT NULL, title TEXT NOT NULL, recipient TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '', cancelled TEXT, by TEXT NOT NULL, by_id INTEGER NOT NULL, at INTEGER NOT NULL, UNIQUE (department_id, type, year, count));
CREATE TABLE IF NOT EXISTS downloads (id INTEGER PRIMARY KEY, title TEXT NOT NULL, category TEXT NOT NULL, about TEXT NOT NULL DEFAULT '', departments TEXT NOT NULL DEFAULT '[]', share TEXT UNIQUE, count INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL, updated_by TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS files (id TEXT PRIMARY KEY, download_id INTEGER REFERENCES downloads(id) ON DELETE CASCADE, version INTEGER, name TEXT NOT NULL, size INTEGER NOT NULL, by TEXT NOT NULL, by_id INTEGER NOT NULL, at INTEGER NOT NULL, UNIQUE (download_id, version));
`);
  const { user_version } = open.prepare("PRAGMA user_version").get() as { user_version: number };
  if (user_version < 1) {
    open.exec(`
INSERT OR IGNORE INTO departments (name, code) VALUES ('Business Development', 'BS'), ('Brand Development', 'BrD');
INSERT OR IGNORE INTO reference_types (code, name) VALUES ('DOC', 'Document');
PRAGMA user_version = 1;`);
  }
});
