import "server-only";
import { openDb } from "@/lib/cms/db";

/** Visits of the website, in their own file: they grow fast, and nothing else needs them. No names, no internet addresses, no cookies. */
export const { db, all, one, run } = openDb("visits.db", (open) => {
  open.exec(`
CREATE TABLE IF NOT EXISTS days (day TEXT PRIMARY KEY, salt TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS hits (id INTEGER PRIMARY KEY, at INTEGER NOT NULL, day TEXT NOT NULL, visitor TEXT NOT NULL, kind TEXT NOT NULL, path TEXT NOT NULL, source TEXT NOT NULL DEFAULT '', campaign TEXT NOT NULL DEFAULT '', device TEXT NOT NULL DEFAULT '', country TEXT NOT NULL DEFAULT '', seconds INTEGER NOT NULL DEFAULT 0, key TEXT);
CREATE INDEX IF NOT EXISTS hits_day ON hits (day, kind);
CREATE INDEX IF NOT EXISTS hits_visitor ON hits (visitor, at);
CREATE UNIQUE INDEX IF NOT EXISTS hits_key ON hits (key);`);
});
