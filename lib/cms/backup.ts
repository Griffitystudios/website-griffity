import "server-only";
import { existsSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { backupDir, db } from "./db";

const KEEP = 14;

/** One copy of the database a day, for the last 14 days. Uploaded pictures are never changed, so they need no copies. */
function backup() {
  try {
    const file = path.join(backupDir, `griffity-${new Date().toISOString().slice(0, 10)}.db`);
    if (!existsSync(file)) db().prepare("VACUUM INTO ?").run(file);
    const old = readdirSync(backupDir).filter((f) => /^griffity-\d{4}-\d\d-\d\d\.db$/.test(f)).sort().slice(0, -KEEP);
    for (const f of old) rmSync(path.join(backupDir, f));
  } catch (error) {
    console.error("Backup failed:", error);
  }
}

export function startBackups() {
  backup();
  setInterval(backup, 60 * 60_000).unref();
}
