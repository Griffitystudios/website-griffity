import "server-only";
import { randomBytes } from "node:crypto";
import { createReadStream, createWriteStream, rmSync } from "node:fs";
import { rename, rm, stat, statfs } from "node:fs/promises";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as WebStream } from "node:stream/web";
import { levelOf, type User } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { log, privateDir } from "@/lib/cms/db";
import { all, one, run, together } from "./db";

export const MAX_MB = 50;
const allowed = /\.(pdf|docx?|dotx?|xlsx?|xltx?|csv|pptx?|potx|txt|rtf|odt|ods|odp|png|jpe?g|webp|svg|gif|ai|psd|eps|indd|idml|fig|xd|ttf|otf|woff2?|zip|mp4|mp3)$/i;

export type Version = { version: number; name: string; size: number; by: string; at: number };
export type Download = { id: number; title: string; category: string; about: string; departments: number[]; share: string | null; count: number; updatedAt: number; updatedBy: string; file: Version; older: Version[] };
type Row = { id: number; title: string; category: string; about: string; departments: string; share: string | null; count: number; updated_at: number; updated_by: string };

const maySee = (user: User, departments: number[]) => !departments.length || levelOf(user, "downloads") >= 2 || (user.department !== null && departments.includes(user.department));
const text = (value: unknown, label: string, max: number) => {
  const clean = typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
  if (clean.length > max) throw new Problem(`“${label}” is too long.`);
  return clean;
};

export function listDownloads(user: User): Download[] {
  const manage = levelOf(user, "downloads") >= 2;
  const files = Map.groupBy(all<Version & { download_id: number }>("SELECT download_id, version, name, size, by, at FROM files WHERE download_id IS NOT NULL ORDER BY version DESC"), (f) => f.download_id);
  return all<Row>("SELECT * FROM downloads ORDER BY category COLLATE NOCASE, title COLLATE NOCASE").flatMap((r) => {
    const departments = JSON.parse(r.departments) as number[];
    const [file, ...older] = (files.get(r.id) ?? []).map(({ version, name, size, by, at }) => ({ version, name, size, by, at }));
    if (!file || !maySee(user, departments)) return [];
    return [{ id: r.id, title: r.title, category: r.category, about: r.about, departments: manage ? departments : [], share: manage ? r.share : null, count: r.count, updatedAt: r.updated_at, updatedBy: r.updated_by, file, older: manage ? older : [] }];
  });
}

// ----- Uploading: the file comes first, then its details -----

export async function takeUpload(user: User, name: string, body: WebStream) {
  const clean = path.basename(name).replace(/[\u0000-\u001f\u007f<>:"/\\|?*]+/g, " ").trim().slice(-150);
  if (!allowed.test(clean)) throw new Problem("This kind of file cannot be added. Put it in a ZIP file first.");
  const disk = await statfs(privateDir);
  if (disk.bavail * disk.bsize < 2 * 1024 ** 3) throw new Problem("The server is almost full. Ask an admin to make space first.");
  const id = randomBytes(18).toString("base64url");
  const part = path.join(privateDir, `${id}.part`);
  let size = 0;
  const count = new Transform({
    transform(chunk, _, next) {
      size += chunk.length;
      next(size > MAX_MB * 1024 ** 2 ? new Problem(`This file is too big. The most is ${MAX_MB} MB.`) : null, chunk);
    },
  });
  try {
    await pipeline(Readable.fromWeb(body), count, createWriteStream(part, { flags: "wx" }));
    if (!size) throw new Problem("This file is empty.");
    await rename(part, path.join(privateDir, id));
  } catch (error) {
    await rm(part, { force: true });
    throw error;
  }
  run("INSERT INTO files (id, name, size, by, by_id, at) VALUES (?, ?, ?, ?, ?, ?)", id, clean, size, user.name, user.id, Date.now());
  return { id, name: clean, size };
}

/** Uploads that were never saved, for example because the browser was closed. */
export function dropUnusedUploads() {
  for (const { id } of all<{ id: string }>("SELECT id FROM files WHERE download_id IS NULL AND id NOT IN (SELECT file_id FROM project_files) AND id NOT IN (SELECT file_id FROM email_files WHERE file_id IS NOT NULL) AND id NOT IN (SELECT file_id FROM doc_files) AND id NOT IN (SELECT file_id FROM inbox WHERE file_id IS NOT NULL) AND id NOT IN (SELECT file_id FROM custom_codes WHERE file_id IS NOT NULL) AND at < ?", Date.now() - 86_400_000)) {
    rmSync(path.join(privateDir, id), { force: true });
    run("DELETE FROM files WHERE id = ?", id);
  }
}

export type DownloadInput = { title: string; category: string; about: string; departments: number[] };
export function saveDownload(user: User, id: number | null, input: DownloadInput, upload: string | null) {
  const title = text(input.title, "Name", 120);
  const category = text(input.category, "Category", 60);
  const about = text(input.about, "About", 300);
  if (!title) throw new Problem("“Name” is empty.");
  if (!category) throw new Problem("“Category” is empty.");
  const known = new Set(all<{ id: number }>("SELECT id FROM departments").map((d) => d.id));
  const departments = [...new Set((Array.isArray(input.departments) ? input.departments : []).map(Number))].filter((d) => known.has(d));
  if (id === null && !upload) throw new Problem("Choose a file first.");
  const now = Date.now();
  together(() => {
    let target = id;
    if (target === null) target = Number(run("INSERT INTO downloads (title, category, about, departments, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?)", title, category, about, JSON.stringify(departments), now, user.name).lastInsertRowid);
    else if (!run("UPDATE downloads SET title = ?, category = ?, about = ?, departments = ?, updated_at = ?, updated_by = ? WHERE id = ?", title, category, about, JSON.stringify(departments), now, user.name, target).changes) throw new Problem("This file was deleted by someone else.");
    if (upload) {
      const next = one<{ n: number }>("SELECT COALESCE(MAX(version), 0) + 1 AS n FROM files WHERE download_id = ?", target)!.n;
      if (!run("UPDATE files SET download_id = ?, version = ? WHERE id = ? AND download_id IS NULL AND by_id = ?", target, next, upload, user.id).changes) throw new Problem("The upload was not found. Choose the file again.");
    }
  });
  log(user.name, id === null ? `Added “${title}” to Downloads` : upload ? `Added a new version of “${title}” to Downloads` : `Changed “${title}” in Downloads`);
}

export function shareDownload(user: User, id: number, on: boolean): string | null {
  const row = one<{ title: string; share: string | null }>("SELECT title, share FROM downloads WHERE id = ?", id);
  if (!row) throw new Problem("This file was deleted by someone else.");
  if (on === Boolean(row.share)) return row.share;
  // A new link every time, so a link that was turned off never works again
  const share = on ? randomBytes(18).toString("base64url") : null;
  run("UPDATE downloads SET share = ? WHERE id = ?", share, id);
  log(user.name, on ? `Turned on the share link of “${row.title}”` : `Turned off the share link of “${row.title}”`);
  return share;
}

export function deleteDownload(user: User, id: number) {
  const row = one<{ title: string }>("SELECT title FROM downloads WHERE id = ?", id);
  if (!row) return;
  const files = all<{ id: string }>("SELECT id FROM files WHERE download_id = ?", id);
  run("DELETE FROM downloads WHERE id = ?", id);
  for (const f of files) rmSync(path.join(privateDir, f.id), { force: true });
  log(user.name, `Deleted “${row.title}” from Downloads`);
}

// ----- Sending a file -----

type Stored = { id: string; name: string };
export function fileFor(user: User, id: number, version: number | null): Stored | null {
  const row = one<{ departments: string }>("SELECT departments FROM downloads WHERE id = ?", id);
  if (!row || !maySee(user, JSON.parse(row.departments))) return null;
  if (version !== null && levelOf(user, "downloads") < 2) return null;
  return (version === null ? one<Stored>("SELECT id, name FROM files WHERE download_id = ? ORDER BY version DESC LIMIT 1", id) : one<Stored>("SELECT id, name FROM files WHERE download_id = ? AND version = ?", id, version)) ?? null;
}
export const sharedFile = (share: string) => {
  const row = one<{ id: number }>("SELECT id FROM downloads WHERE share = ?", share);
  return row ? { download: row.id, file: one<Stored>("SELECT id, name FROM files WHERE download_id = ? ORDER BY version DESC LIMIT 1", row.id)! } : null;
};
export const countDownload = (id: number) => run("UPDATE downloads SET count = count + 1 WHERE id = ?", id);

/** Always as a download, never opened inside the website, so a file can never run anything here. */
export async function sendFile(file: Stored): Promise<Response> {
  const full = path.join(privateDir, file.id);
  const info = await stat(full).catch(() => null);
  if (!info) return new Response("Not found", { status: 404 });
  const plain = file.name.replace(/[^\x20-\x7e]|["\\%]/g, "_");
  const precise = encodeURIComponent(file.name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return new Response(Readable.toWeb(createReadStream(full)) as ReadableStream, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Length": String(info.size),
      "Content-Disposition": `attachment; filename="${plain}"; filename*=UTF-8''${precise}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, nofollow",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
