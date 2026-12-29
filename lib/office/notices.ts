import "server-only";
import { after } from "next/server";
import { escapeHtml, sendFormMail } from "@/lib/form-security";
import { address } from "./address";
import { all, one, run } from "./db";
import { getPeople } from "./people";

// Small messages for people in the office: "Ram gave you a task". Important ones also go out by email.

export type Notice = { id: number; text: string; href: string; seen: boolean; at: number };

export function notify(to: (number | null | undefined)[], from: number | null, text: string, href: string, mail = false) {
  const people = getPeople();
  const ids = [...new Set(to)].filter((id): id is number => typeof id === "number" && id !== from && people.some((p) => p.id === id && p.active));
  for (const id of ids) {
    run("INSERT INTO notices (user_id, text, href, at) VALUES (?, ?, ?, ?)", id, text.slice(0, 300), href, Date.now());
    run("DELETE FROM notices WHERE user_id = ? AND id <= (SELECT MAX(id) FROM notices WHERE user_id = ?) - 5000", id, id);
  }
  if (!mail || !process.env.SENDER_MAIL || !process.env.EMAIL_PASS) return;
  const link = address() + href;
  after(() => Promise.all(people.filter((p) => ids.includes(p.id)).map((p) => sendFormMail({ fromName: "Griffity Studios", subject: text.slice(0, 120), text: `Hi ${p.name},\n\n${text}\n\n${link}`, html: `<p>Hi ${escapeHtml(p.name)},</p><p>${escapeHtml(text)}</p><p><a href="${link}">Open it in the office</a></p>` }, process.env.SENDER_MAIL, p.email).catch((error) => console.error("Notice email failed:", error)))));
}
export const unseen = (user: number) => one<{ n: number }>("SELECT COUNT(*) AS n FROM notices WHERE user_id = ? AND seen = 0", user)!.n;
export const listNotices = (user: number, most = 100) => all<{ id: number; text: string; href: string; seen: number; at: number }>("SELECT id, text, href, seen, at FROM notices WHERE user_id = ? ORDER BY id DESC LIMIT ?", user, most).map((n): Notice => ({ ...n, seen: n.seen === 1 }));
export const markSeen = (user: number, id: number | null) => (id === null ? run("UPDATE notices SET seen = 1 WHERE user_id = ?", user) : run("UPDATE notices SET seen = 1 WHERE user_id = ? AND id = ?", user, id));
