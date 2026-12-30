import "server-only";
import { existsSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { db as office } from "@/lib/office/db";
import { dropUnusedUploads } from "@/lib/office/downloads";
import { dropOldFiles } from "@/lib/office/emails";
import { backupDir, db } from "./db";

const KEEP = 14;

/** One copy of both databases a day, for the last 14 days. Uploaded files are never changed, so they need no copies. */
function backup() {
  try {
    for (const [name, open] of [["griffity", db], ["office", office]] as const) {
      const file = path.join(backupDir, `${name}-${new Date().toISOString().slice(0, 10)}.db`);
      if (!existsSync(file)) open().prepare("VACUUM INTO ?").run(file);
      const old = readdirSync(backupDir).filter((f) => new RegExp(`^${name}-\\d{4}-\\d\\d-\\d\\d\\.db$`).test(f)).sort().slice(0, -KEEP);
      for (const f of old) rmSync(path.join(backupDir, f));
    }
    dropOldFiles();
    dropUnusedUploads();
  } catch (error) {
    console.error("Backup failed:", error);
  }
}

export function startBackups() {
  backup();
  setInterval(backup, 60 * 60_000).unref();
}
