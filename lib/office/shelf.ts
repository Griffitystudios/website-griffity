import "server-only";
import type { User } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { log } from "@/lib/cms/db";
import { all, one, run } from "./db";

// Prompts and links that are worth keeping. Everyone in the office sees all of them and can add one.

export type ShelfKind = "prompt" | "link";
export type ShelfItem = { id: number; kind: ShelfKind; title: string; text: string; url: string; topic: string; by: string; mine: boolean; at: number; changed: number };
export type ShelfInput = { kind: ShelfKind; title: string; text: string; url: string; topic: string };

const line = (value: unknown, label: string, max: number) => {
  const clean = String(value ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
  if (clean.length > max) throw new Problem(`“${label}” is too long.`);
  return clean;
};
export const listShelf = (user: User) => all<Omit<ShelfItem, "mine"> & { by_id: number }>("SELECT id, kind, title, text, url, topic, by, by_id, at, updated_at AS changed FROM shelf ORDER BY id DESC").map(({ by_id, ...x }): ShelfItem => ({ ...x, mine: by_id === user.id }));

function values(input: ShelfInput) {
  const kind: ShelfKind = input.kind === "link" ? "link" : "prompt";
  const title = line(input.title, "Name", 120), topic = line(input.topic, "Topic", 40);
  const text = String(input.text ?? "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim();
  if (!title) throw new Problem("Write a name.");
  if (text.length > (kind === "prompt" ? 30_000 : 1000)) throw new Problem(kind === "prompt" ? "The prompt is too long. The most is 30,000 letters." : "The note is too long.");
  if (kind === "prompt" && !text) throw new Problem("Write the prompt.");
  let url = "";
  if (kind === "link") {
    url = line(input.url, "Link", 2000);
    if (!url) throw new Problem("Paste the link.");
    if (!/^[a-z][a-z0-9+.-]*:/i.test(url)) url = `https://${url}`;
    const ok = URL.canParse(url) && /^https?:$/.test(new URL(url).protocol) && new URL(url).hostname.includes(".");
    if (!ok) throw new Problem("This is not a web address. It looks like https://example.com");
    url = new URL(url).href;
  }
  return { kind, title, topic, text, url };
}
export function saveShelf(user: User, id: number | null, input: ShelfInput) {
  const v = values(input), now = Date.now();
  if (v.kind === "link" && one("SELECT 1 FROM shelf WHERE kind = 'link' AND url = ? AND id <> ?", v.url, id ?? -1)) throw new Problem("Someone already added this link.");
  if (id === null) {
    run("INSERT INTO shelf (kind, title, text, url, topic, by, by_id, at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", v.kind, v.title, v.text, v.url, v.topic, user.name, user.id, now, now);
    return log(user.name, `Added the ${v.kind} “${v.title}”`);
  }
  may(user, id);
  run("UPDATE shelf SET title = ?, text = ?, url = ?, topic = ?, updated_at = ? WHERE id = ? AND kind = ?", v.title, v.text, v.url, v.topic, now, id, v.kind);
}
/** People change their own. A super admin can change everything. */
function may(user: User, id: number) {
  const row = one<{ kind: string; title: string; by_id: number }>("SELECT kind, title, by_id FROM shelf WHERE id = ?", id);
  if (!row) throw new Problem("This was deleted by someone else.");
  if (row.by_id !== user.id && !user.admin) throw new Problem("Only the person who added it, or an admin, can do this.");
  return row;
}
export function dropShelf(user: User, id: number) {
  const row = may(user, id);
  run("DELETE FROM shelf WHERE id = ?", id);
  log(user.name, `Deleted the ${row.kind} “${row.title}”`);
}
