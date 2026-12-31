import "server-only";
import { existsSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { db as office } from "@/lib/office/db";
import { dropUnusedUploads } from "@/lib/office/downloads";
import { dropOldFiles } from "@/lib/office/emails";
import { dropOldCvs } from "@/lib/office/inbox";
import { dropOldVisits } from "@/lib/visits/count";
import { db as visits } from "@/lib/visits/db";
import { backupDir, db } from "./db";

const KEEP = 14;

/** One copy of the databases a day, for the last 14 days (visits: 2 days, they are big). Uploaded files are never changed, so they need no copies. */
function backup() {
  try {
    for (const [name, open, keep] of [["griffity", db, KEEP], ["office", office, KEEP], ["visits", visits, 2]] as const) {
      const file = path.join(backupDir, `${name}-${new Date().toISOString().slice(0, 10)}.db`);
      if (!existsSync(file)) open().prepare("VACUUM INTO ?").run(file);
      const old = readdirSync(backupDir).filter((f) => new RegExp(`^${name}-\\d{4}-\\d\\d-\\d\\d\\.db$`).test(f)).sort().slice(0, -keep);
      for (const f of old) rmSync(path.join(backupDir, f));
    }
    dropOldFiles();
    dropOldCvs();
    dropOldVisits();
    dropUnusedUploads();
  } catch (error) {
    console.error("Backup failed:", error);
  }
}

export function startBackups() {
  backup();
  setInterval(backup, 60 * 60_000).unref();
}
