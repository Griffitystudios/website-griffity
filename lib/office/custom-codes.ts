import "server-only";
import { rmSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { User } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { log, privateDir } from "@/lib/cms/db";
import { address } from "./address";
import { newCode } from "./code";
import { codePng, codeSvg, ontoPdf, ontoPicture } from "./code-draw";
import { firstLook, places, type CodeLook, type Place } from "./code-words";
import { all, one, run } from "./db";
import { isDay } from "./settings";

// QR codes for files that were not made in the office. Every caller checks that it is a super admin.

type Row = { id: number; code: string; title: string; person: string; day: string; note: string; file_id: string | null; file_name: string; look: string; shown: number; cancelled: string | null; by: string; at: number };
export type CodeInput = { title: string; person: string; day: string; note: string; shown: boolean; look: CodeLook };
export type CustomCode = CodeInput & { id: number; link: string; file: string; cancelled: string | null; by: string; at: number };

const line = (value: unknown, label: string, max: number) => { const t = String(value ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim(); if (t.length > max) throw new Problem(`“${label}” is too long.`); return t; };
const between = (value: unknown, label: string, least: number, most: number) => { const n = Number(value); if (!Number.isFinite(n) || n < least || n > most) throw new Problem(`“${label}” can be ${least} to ${most} mm.`); return Math.round(n * 10) / 10; };
const linkOf = (code: string) => `${address()}/check/${code}`;
const row = (id: number) => { const r = one<Row>("SELECT * FROM custom_codes WHERE id = ?", id); if (!r) throw new Problem("This QR code was not found."); return r; };
const lookOf = (r: Row): CodeLook => ({ ...firstLook, ...JSON.parse(r.look) });

export const listCodes = (): CustomCode[] => all<Row>("SELECT * FROM custom_codes ORDER BY id DESC LIMIT 2000").map((r) => ({ id: r.id, title: r.title, person: r.person, day: r.day, note: r.note, shown: r.shown === 1, look: lookOf(r), link: linkOf(r.code), file: r.file_id ? r.file_name : "", cancelled: r.cancelled, by: r.by, at: r.at }));

export function saveCode(user: User, id: number | null, input: CodeInput): number {
  const title = line(input.title, "What is it?", 160);
  if (title.length < 3) throw new Problem("Write what it is.");
  if (!isDay(String(input.day))) throw new Problem("Choose the date.");
  const l = input.look ?? firstLook;
  const look: CodeLook = { place: l.place in places ? (l.place as Place) : "bottom-right", size: between(l.size, "Size", 12, 80), edge: between(l.edge, "From the edge", 0, 100), pages: (["last", "first", "all"] as const).find((p) => p === l.pages) ?? "last", words: l.words === true, back: l.back === true, light: l.light === true };
  const values = [title, line(input.person, "Who is it for?", 160), String(input.day), line(input.note, "Note", 300), JSON.stringify(look), input.shown === true ? 1 : 0];
  if (id === null) {
    const made = Number(run("INSERT INTO custom_codes (title, person, day, note, look, shown, code, by, by_id, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", ...values, newCode(), user.name, user.id, Date.now()).lastInsertRowid);
    log(user.name, `Made a QR code for “${title}”`);
    return made;
  }
  const old = row(id);
  if (old.cancelled !== null) throw new Problem("This QR code is cancelled.");
  run("UPDATE custom_codes SET title = ?, person = ?, day = ?, note = ?, look = ?, shown = ? WHERE id = ?", ...values, id);
  if (old.title !== title || old.person !== values[1] || old.day !== values[2] || old.note !== values[3]) log(user.name, `Changed the QR code “${title}”`);
  return id;
}
export function cancelCode(user: User, id: number, reason: string) {
  const r = row(id), why = line(reason, "Reason", 200);
  if (!why) throw new Problem("Write why it is cancelled.");
  if (r.cancelled !== null) throw new Problem("This QR code is cancelled already.");
  run("UPDATE custom_codes SET cancelled = ? WHERE id = ?", why, id);
  log(user.name, `Cancelled the QR code “${r.title}”: ${why}`);
}
const forget = (file: string | null) => { if (file) { rmSync(path.join(privateDir, file), { force: true }); run("DELETE FROM files WHERE id = ?", file); } };
/** Before a file is taken, so nothing is kept for a code that is not there */
export function mayTakeFile(id: number) { if (row(id).cancelled !== null) throw new Problem("This QR code is cancelled."); }
export function setCodeFile(id: number, file: { id: string; name: string }) {
  const old = row(id);
  run("UPDATE custom_codes SET file_id = ?, file_name = ? WHERE id = ?", file.id, file.name, id);
  forget(old.file_id);
}
export function dropCodeFile(id: number) { const old = row(id); run("UPDATE custom_codes SET file_id = NULL, file_name = '', shown = 0 WHERE id = ?", id); forget(old.file_id); }

export type Made = { data: Buffer; type: string; name: string };
const stem = (t: string) => t.replace(/[^\p{L}\p{M}\p{N} ._-]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, 100) || "QR code";
async function withCode(r: Row): Promise<Made | null> {
  if (!r.file_id) return null;
  const file = await readFile(path.join(privateDir, r.file_id)).catch(() => null);
  if (!file) return null;
  const pdf = file.subarray(0, 1024).includes("%PDF-"), end = r.file_name.split(".").pop()!.toLowerCase();
  return { data: await (pdf ? ontoPdf : ontoPicture)(file, linkOf(r.code), lookOf(r)), type: pdf ? "application/pdf" : end === "png" ? "image/png" : end === "webp" ? "image/webp" : "image/jpeg", name: `${stem(r.file_name.replace(/\.\w+$/, ""))} with QR.${pdf ? "pdf" : end}` };
}
export async function codeFile(id: number, kind: string): Promise<Made | null> {
  const r = one<Row>("SELECT * FROM custom_codes WHERE id = ?", id);
  if (!r) return null;
  const name = stem(`QR ${r.title}${r.person ? ` ${r.person}` : ""}`);
  if (kind === "png") return { data: await codePng(linkOf(r.code), lookOf(r)), type: "image/png", name: `${name}.png` };
  if (kind === "svg") return { data: Buffer.from(codeSvg(linkOf(r.code), lookOf(r))), type: "image/svg+xml", name: `${name}.svg` };
  return kind === "file" ? withCode(r) : null;
}

const byCode = (code: string) => (/^[A-Za-z0-9]{14}$/.test(code) ? one<Row>("SELECT * FROM custom_codes WHERE code = ?", code) : undefined);
/** For anyone who scans it */
export function checkCustom(code: string) {
  const r = byCode(code);
  return r ? { title: r.title, person: r.person, day: r.day, note: r.note, cancelled: r.cancelled !== null, shown: r.shown === 1 && r.file_id !== null && r.cancelled === null } : null;
}
export const shownFile = async (code: string) => { const r = byCode(code); return r && checkCustom(code)!.shown ? withCode(r) : null; };
