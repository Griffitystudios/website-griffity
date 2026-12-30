import "server-only";
import { randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import type { DatabaseSync } from "node:sqlite";

/** The only folder that is written to: the database, uploads and backups. */
export const dataDir = process.env.DATA_DIR || path.join(/*turbopackIgnore: true*/ process.cwd(), "data");
export const uploadDir = path.join(dataDir, "uploads");
/** Company files. Never public: they are only sent after checking who asks. */
export const privateDir = path.join(dataDir, "private");
export const backupDir = path.join(dataDir, "backups");

const tables = `
CREATE TABLE IF NOT EXISTS roles (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE, about TEXT NOT NULL DEFAULT '', admin INTEGER NOT NULL DEFAULT 0, permissions TEXT NOT NULL DEFAULT '{}');
CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE COLLATE NOCASE, password TEXT, role_id INTEGER NOT NULL REFERENCES roles(id), active INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL, last_seen INTEGER);
CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS password_links (id TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS spare_codes (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, code TEXT NOT NULL, PRIMARY KEY (user_id, code));
CREATE TABLE IF NOT EXISTS items (id INTEGER PRIMARY KEY, collection TEXT NOT NULL, slug TEXT NOT NULL, position INTEGER NOT NULL DEFAULT 0, draft TEXT NOT NULL, live TEXT, live_slug TEXT, review INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, updated_by TEXT NOT NULL, published_at INTEGER, UNIQUE (collection, slug));
CREATE TABLE IF NOT EXISTS pages (key TEXT PRIMARY KEY, draft TEXT NOT NULL, live TEXT NOT NULL, review INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL, updated_by TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS versions (id INTEGER PRIMARY KEY, target TEXT NOT NULL, data TEXT NOT NULL, at INTEGER NOT NULL, by TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS versions_target ON versions (target, id);
CREATE TABLE IF NOT EXISTS old_addresses (collection TEXT NOT NULL, slug TEXT NOT NULL, item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE, PRIMARY KEY (collection, slug));
CREATE TABLE IF NOT EXISTS media (url TEXT PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL, width INTEGER, height INTEGER, size INTEGER NOT NULL, blur TEXT, at INTEGER NOT NULL, by TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS activity (id INTEGER PRIMARY KEY, at INTEGER NOT NULL, by TEXT NOT NULL, text TEXT NOT NULL);
`;

type Value = string | number | null | Uint8Array;

/** Opens a database file in the data folder. Kept on globalThis, because Next.js can load this file more than once. */
export function openDb(name: string, prepare: (db: DatabaseSync) => void) {
  const store = globalThis as unknown as { griffityDbs?: Record<string, DatabaseSync> };
  const db = (): DatabaseSync => {
    const known = (store.griffityDbs ??= {});
    if (known[name]) return known[name];
    for (const dir of [dataDir, uploadDir, privateDir, backupDir]) mkdirSync(dir, { recursive: true });
    const { DatabaseSync } = process.getBuiltinModule("node:sqlite");
    const open = new DatabaseSync(path.join(dataDir, name));
    open.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
    prepare(open);
    return (known[name] = open);
  };
  // Rows are copied into plain objects, because only those can be sent to the screens in the browser
  const all = <T>(sql: string, ...values: Value[]) => db().prepare(sql).all(...values).map((row) => ({ ...row })) as T[];
  const one = <T>(sql: string, ...values: Value[]) => {
    const row = db().prepare(sql).get(...values);
    return (row && { ...row }) as T | undefined;
  };
  const run = (sql: string, ...values: Value[]) => db().prepare(sql).run(...values);
  /** Everything inside happens, or nothing does. */
  const together = <T>(work: () => T): T => {
    db().exec("BEGIN IMMEDIATE");
    try {
      const result = work();
      db().exec("COMMIT");
      return result;
    } catch (error) {
      db().exec("ROLLBACK");
      throw error;
    }
  };
  return { db, all, one, run, together };
}

export const addColumn = (open: DatabaseSync, table: string, column: string, type: string) => {
  if (!open.prepare(`PRAGMA table_info(${table})`).all().some((c) => c.name === column)) open.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
};

/** The website's content, and everyone who can sign in. Company records are in lib/office/db.ts. */
export const { db, all, one, run, together } = openDb("griffity.db", (open) => {
  open.exec(tables);
  // Added later, so databases that already exist get them too
  addColumn(open, "users", "department_id", "INTEGER");
  addColumn(open, "users", "code_secret", "TEXT"); // for the phone code
  addColumn(open, "users", "code_on", "INTEGER NOT NULL DEFAULT 0");
  addColumn(open, "users", "code_step", "INTEGER NOT NULL DEFAULT 0"); // last code used, so it cannot be used twice
  addColumn(open, "sessions", "waiting", "INTEGER NOT NULL DEFAULT 0"); // password was right, phone code still missing
});

export const secret = () => randomBytes(32).toString("base64url");

export function log(by: string, text: string) {
  run("INSERT INTO activity (at, by, text) VALUES (?, ?, ?)", Date.now(), by, text);
  run("DELETE FROM activity WHERE id <= (SELECT MAX(id) - 2000 FROM activity)");
}
