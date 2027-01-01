import "server-only";
import { randomInt } from "node:crypto";
import { levelOf, type User } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { log } from "@/lib/cms/db";
import { address } from "./address";
import type { Asset, AssetFull, AssetInput, AssetState, AssetStep, AssetMove } from "./asset-words";
import { all, one, run, together } from "./db";
import { paisa } from "./payroll";
import { getSetting, isDay } from "./settings";

// Laptops, cameras, furniture. Each one has a number and a code for its sticker that never change and are never used again.

type Row = { id: number; code: string; name: string; category: string; serial: string; holder: string; state: AssetState; bought: string; price: number | null; note: string; departmentId: number | null; department: string | null };
const select = "SELECT a.id, a.code, a.name, a.category, a.serial, a.holder, a.state, a.bought, a.price, a.note, a.department_id AS departmentId, d.name AS department FROM assets a LEFT JOIN departments d ON d.id = a.department_id";

// The number of the row is the number on the sticker
export const assetNumber = (id: number) => `${getSetting("paper").code}-AST-${String(id).padStart(3, "0")}`;
/** Capital letters and digits only, in a link of only capitals: that makes the squares of the QR code bigger, so a small sticker still scans */
const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const assetCode = () => Array.from({ length: 8 }, () => letters[randomInt(letters.length)]).join("");
const linkOf = (code: string) => `${address().toUpperCase()}/A/${code}`;

const text = (value: unknown, label: string, max: number) => {
  const v = String(value ?? "").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").replace(/[^\S\n]+/g, " ").trim();
  if (v.length > max) throw new Problem(`“${label}” is too long.`);
  return v;
};
const line = (value: unknown, label: string, max: number) => text(value, label, max).replace(/\s+/g, " ");
/** Level 2 and up sees every department. Things without a department are for everyone. */
const mine = (user: User, department: number | null) => levelOf(user, "records") >= 2 || (levelOf(user, "records") === 1 && (department === null || department === user.department));
const dayOf = (at: number) => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kathmandu" });

const short = (r: Row): Asset => ({ id: r.id, number: assetNumber(r.id), name: r.name, category: r.category, holder: r.holder, state: r.state, department: r.department });
const full = (r: Row, user: User): AssetFull => ({
  ...short(r), serial: r.serial, bought: r.bought, note: r.note, price: user.admin ? r.price : null, link: linkOf(r.code), code: r.code,
  since: r.holder ? dayOf(one<{ at: number }>("SELECT at FROM asset_steps WHERE asset_id = ? AND step = 'given' ORDER BY id DESC LIMIT 1", r.id)?.at ?? 0) : "",
});

export const listAssets = (user: User): Asset[] => (levelOf(user, "records") < 1 ? [] : all<Row>(`${select} WHERE a.gone = 0 ORDER BY a.id DESC LIMIT 3000`).filter((r) => mine(user, r.departmentId)).map(short));
const row = (id: number) => one<Row>(`${select} WHERE a.id = ? AND a.gone = 0`, id);

const words: Record<AssetMove | "added", (person: string) => string> = { added: () => "Added to the list", given: (p) => `Given to ${p}`, store: () => "Back in store", repair: () => "Sent to repair", lost: () => "Lost or gone" };
export function getAsset(user: User, id: number): { asset: AssetFull; steps: AssetStep[] } | null {
  const r = row(id);
  if (!r || !mine(user, r.departmentId)) return null;
  const steps = all<{ id: number; step: AssetMove | "added"; person: string; note: string; by: string; at: number }>("SELECT id, step, person, note, by, at FROM asset_steps WHERE asset_id = ? ORDER BY id DESC LIMIT 300", id);
  return { asset: full(r, user), steps: steps.map((s) => ({ id: s.id, words: words[s.step](s.person), note: s.note, by: s.by, day: dayOf(s.at) })) };
}
/** Where a scanned sticker leads. Someone without rights for it sees only what it is and who has it. */
export function scanned(code: string, user: User | null): { number: string; seen: AssetFull | null; more: boolean } | null {
  const r = /^[A-Za-z0-9]{8}$/.test(code) ? one<Row>(`${select} WHERE a.code = ?`, code.toUpperCase()) : undefined;
  if (!r) return null;
  const gone = !row(r.id);
  if (!user || gone) return { number: assetNumber(r.id), seen: null, more: false };
  const more = mine(user, r.departmentId), seen = full(r, user);
  return { number: seen.number, seen: more ? seen : { ...seen, serial: "", bought: "", note: "", price: null }, more };
}
/** For the stickers, in the order of their numbers */
export const stickersFor = (user: User, ids: number[]) => [...new Set(ids)].map(row).filter((r): r is Row => Boolean(r && mine(user, r.departmentId))).sort((a, b) => a.id - b.id).map((r) => ({ number: assetNumber(r.id), link: linkOf(r.code) }));

const allowed = (user: User, id: number) => {
  const r = row(id);
  if (!r || !mine(user, r.departmentId)) throw new Problem("This was not found.");
  return r;
};
const step = (id: number, what: AssetMove | "added", person: string, note: string, user: User) => run("INSERT INTO asset_steps (asset_id, step, person, note, by, by_id, at) VALUES (?, ?, ?, ?, ?, ?, ?)", id, what, person, note, user.name, user.id, Date.now());

export function saveAsset(user: User, id: number | null, input: AssetInput): number {
  if (levelOf(user, "records") < 1) throw new Problem("Your role does not allow this.");
  const name = line(input.name, "Name", 120);
  if (name.length < 2) throw new Problem("Write the name.");
  const bought = String(input.bought ?? "").trim();
  if (bought && !isDay(bought)) throw new Problem("Check the day it was bought.");
  const category = line(input.category, "Kind", 60), serial = line(input.serial, "Serial number", 120), note = text(input.note, "Note", 2000), now = Date.now();
  // Someone who cannot see the price never changes it
  const price = user.admin ? paisa(input.price, "Price") || null : undefined;
  if (id === null) {
    if (user.department === null && levelOf(user, "records") < 2) throw new Problem("You are not in a department yet. Ask an admin to choose one for you under People.");
    const holder = line(input.holder, "Who has it", 120);
    return together(() => {
      const made = Number(run("INSERT INTO assets (code, name, category, serial, holder, state, bought, price, note, department_id, by, by_id, at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", assetCode(), name, category, serial, holder, holder ? "In use" : "In store", bought, price ?? null, note, user.department, user.name, user.id, now, now).lastInsertRowid);
      step(made, "added", "", "", user);
      if (holder) step(made, "given", holder, "", user);
      log(user.name, `Added the asset ${assetNumber(made)}, ${name}`);
      return made;
    });
  }
  const old = allowed(user, id);
  run("UPDATE assets SET name = ?, category = ?, serial = ?, bought = ?, price = ?, note = ?, updated_at = ? WHERE id = ?", name, category, serial, bought, price === undefined ? old.price : price, note, now, id);
  log(user.name, `Changed the asset ${assetNumber(id)}, ${name}`);
  return id;
}

const after: Record<AssetMove, AssetState> = { given: "In use", store: "In store", repair: "Being repaired", lost: "Lost or gone" };
export function moveAsset(user: User, id: number, what: AssetMove, input: { person?: string; note?: string }) {
  const old = allowed(user, id);
  if (!Object.hasOwn(after, what)) throw new Problem("Choose what happened.");
  const person = what === "given" ? line(input.person, "Who gets it", 120) : "", note = text(input.note, "Note", 400);
  if (what === "given" && person.length < 2) throw new Problem("Write who gets it.");
  if (old.state === after[what] && old.holder === person) throw new Problem(what === "given" ? `${person} has it already.` : `It is “${old.state}” already.`);
  together(() => {
    run("UPDATE assets SET state = ?, holder = ?, updated_at = ? WHERE id = ?", after[what], person, Date.now(), id);
    step(id, what, person, note, user);
  });
  log(user.name, `${assetNumber(id)}, ${old.name}: ${words[what](person).toLowerCase()}`);
}
/** Hidden, not deleted: its sticker may still be on the thing, and its number must not go to another one */
export function removeAsset(user: User, id: number) {
  if (levelOf(user, "records") < 3) throw new Problem("Your role does not allow this.");
  const old = allowed(user, id);
  run("UPDATE assets SET gone = 1, updated_at = ? WHERE id = ?", Date.now(), id);
  log(user.name, `Removed the asset ${assetNumber(id)}, ${old.name}`);
}
