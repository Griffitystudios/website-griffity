import "server-only";
import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { levelOf, type User } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { log } from "@/lib/cms/db";
import { address } from "./address";
import { all, one, run } from "./db";
import { getInvoice, getReceipt } from "./money";
import type { Proof } from "./pdf";
import { getQuote } from "./quotes";
import { today } from "./references";

// Everyone's own signature, the papers they signed, and the code on each paper that shows it is real.
// A signature is only ever given back to its owner. On paper it is drawn by the server.

// ----- The signature itself -----

/** A photo on white paper becomes ink without a background. A picture that has none already stays as it is. */
export async function readSignature(form: FormData): Promise<{ data: Buffer; width: number; height: number }> {
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) throw new Problem("Choose a picture of your signature.");
  if (file.size > 2_900_000) throw new Problem("This picture is too big. Choose a smaller one.");
  try {
    const input = Buffer.from(await file.arrayBuffer());
    const { format } = await sharp(input).metadata();
    if (!["png", "jpeg", "webp"].includes(format ?? "")) throw new Problem("Use a PNG or JPG picture.");
    const { data, info } = await sharp(input, { limitInputPixels: 40_000_000 }).rotate().resize(1200, 1200, { fit: "inside", withoutEnlargement: true }).ensureAlpha().toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
    const n = info.width * info.height;
    let clear = 0;
    for (let i = 0; i < n; i++) if (data[i * 4 + 3] < 128) clear++;
    if (clear < n * 0.2) {
      // How much darker each point is than the paper around it, so a shadow on the photo does not matter
      const raw = { raw: { width: info.width, height: info.height, channels: 4 as const } };
      const grey = await sharp(data, raw).flatten({ background: "#fff" }).greyscale().raw().toBuffer();
      const single = { raw: { width: info.width, height: info.height, channels: 1 as const } };
      const soft = await sharp(grey, single).median(3).toColourspace("b-w").raw().toBuffer();
      const paper = await sharp(grey, single).blur(Math.max(12, Math.max(info.width, info.height) / 18)).toColourspace("b-w").raw().toBuffer();
      const ink = [0, 0, 0]; let weight = 0;
      for (let i = 0; i < n; i++) {
        const a = Math.max(0, Math.min(1, (1 - soft[i] / Math.max(1, paper[i]) - 0.14) / 0.26));
        data[i * 4 + 3] = Math.round(a * 255);
        if (a > 0.9) { weight++; for (let c = 0; c < 3; c++) ink[c] += data[i * 4 + c]; }
      }
      // One ink colour, without the grey of the paper at the edges
      for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) data[i * 4 + c] = weight ? Math.round((ink[c] / weight) * 0.85) : 0;
    }
    // Cut to the ink. Rows and columns with only a few dots do not count.
    const rows = new Uint32Array(info.height), cols = new Uint32Array(info.width);
    let dark = 0;
    for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) if (data[(y * info.width + x) * 4 + 3] > 90) { rows[y]++; cols[x]++; dark++; }
    const first = (list: Uint32Array) => list.findIndex((v) => v > 1), last = (list: Uint32Array) => list.length - 1 - [...list].reverse().findIndex((v) => v > 1);
    const [left, top, right, bottom] = [first(cols), first(rows), last(cols), last(rows)];
    if (left < 0 || top < 0 || right - left < 20 || bottom - top < 8) throw new Problem("No signature was found in this picture. Sign with a dark pen on white paper.");
    if (dark > (right - left) * (bottom - top) * 0.6) throw new Problem("This picture has too much dark in it. Take the photo in good light, with only the signature.");
    const cut = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).extract({ left, top, width: right - left + 1, height: bottom - top + 1 }).png().toBuffer();
    const out = await sharp(cut).resize(800, 320, { fit: "inside", withoutEnlargement: true }).png({ compressionLevel: 9 }).toBuffer({ resolveWithObject: true });
    return { data: out.data, width: out.info.width, height: out.info.height };
  } catch (error) {
    if (error instanceof Problem) throw error;
    throw new Problem("This picture could not be read. Try another one.");
  }
}
const asPicture = (data: Uint8Array) => `data:image/png;base64,${Buffer.from(data).toString("base64")}`;
export const previewOf = async (form: FormData) => asPicture((await readSignature(form)).data);

type Row = { id: number; picture: Uint8Array; width: number; height: number };
const current = (user: User) => one<Row>("SELECT id, picture, width, height FROM signatures WHERE user_id = ? AND current = 1", user.id);
export const hasSignature = (user: User) => Boolean(one("SELECT 1 FROM signatures WHERE user_id = ? AND current = 1", user.id));
/** Only for the page of the person it belongs to */
export const ownSignature = (user: User) => { const row = current(user); return row ? asPicture(row.picture) : ""; };

/** Signatures on papers stay, because those papers were signed with them */
export function dropSignature(userId: number) {
  run("UPDATE signatures SET current = 0 WHERE user_id = ?", userId);
  run("DELETE FROM signatures WHERE user_id = ? AND id NOT IN (SELECT signature_id FROM signed)", userId);
}
export async function saveSignature(user: User, form: FormData) {
  const s = await readSignature(form);
  dropSignature(user.id);
  run("INSERT INTO signatures (user_id, picture, width, height, current, at) VALUES (?, ?, ?, ?, 1, ?)", user.id, new Uint8Array(s.data), s.width, s.height, Date.now());
  log(user.name, "Changed their own signature");
}
export function removeSignature(user: User) {
  dropSignature(user.id);
  log(user.name, "Removed their own signature");
}

// ----- Signing a paper -----

export type SignedBy = { name: string; day: string; mine: boolean };
const signedRow = (id: number) => one<{ name: string; day: string; byId: number }>("SELECT name, day, by_id AS byId FROM signed WHERE reference_id = ?", id);

/** The paper behind a number, when this person may work with it */
function paperOf(user: User, id: number) {
  const invoice = getInvoice(user, id)?.invoice;
  if (invoice) return { what: "invoice", number: invoice.number, cancelled: invoice.cancelled };
  const quote = getQuote(user, id)?.quote;
  if (quote) return { what: "quotation", number: quote.number, cancelled: quote.cancelled };
  const payment = levelOf(user, "money") >= 2 ? one<{ id: number }>("SELECT id FROM payments WHERE receipt_id = ? ORDER BY id LIMIT 1", id) : undefined;
  const receipt = payment && getReceipt(user, payment.id)?.payment.receipt;
  if (receipt) return { what: "receipt", number: receipt, cancelled: null };
  throw new Problem("This paper was not found.");
}
/** Before a number is taken, so nothing is made when the signature is missing */
export function needSignature(user: User) {
  if (!hasSignature(user)) throw new Problem("Add your signature under My account first.");
}
/** Always with the signature of the person who presses. There is no way to choose someone else's. */
export function signPaper(user: User, id: number) {
  const paper = paperOf(user, id);
  if (paper.cancelled !== null) throw new Problem(`This ${paper.what} is cancelled.`);
  const known = signedRow(id);
  if (known?.byId === user.id) return;
  if (known) throw new Problem(`${known.name} has signed it already.`);
  const own = current(user);
  if (!own) throw new Problem("Add your signature under My account first.");
  run("INSERT INTO signed (reference_id, signature_id, name, by_id, day, at) VALUES (?, ?, ?, ?, ?, ?)", id, own.id, user.name, user.id, today(), Date.now());
  log(user.name, `Signed the ${paper.what} ${paper.number}`);
}
export function unsignPaper(user: User, id: number) {
  const paper = paperOf(user, id);
  if (signedRow(id)?.byId !== user.id) throw new Problem("Only the person who signed it can take the signature off.");
  run("DELETE FROM signed WHERE reference_id = ?", id);
  run("DELETE FROM signatures WHERE current = 0 AND user_id = ? AND id NOT IN (SELECT signature_id FROM signed)", user.id);
  log(user.name, `Took their signature off the ${paper.what} ${paper.number}`);
}
export function signsOf(user: User, ids: (number | null | undefined)[]): Record<number, SignedBy> {
  const rows = all<{ id: number; name: string; day: string; byId: number }>("SELECT reference_id AS id, name, day, by_id AS byId FROM signed WHERE reference_id IN (SELECT value FROM json_each(?))", JSON.stringify(ids.filter(Boolean)));
  return Object.fromEntries(rows.map((r) => [r.id, { name: r.name, day: r.day, mine: r.byId === user.id }]));
}

// ----- The code on every paper -----

const letters = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
function codeFor(id: number) {
  const known = one<{ code: string }>("SELECT code FROM checks WHERE reference_id = ?", id)?.code;
  if (known) return known;
  // 14 letters out of 56: nobody finds a paper by trying
  let code = "";
  while (code.length < 14) for (const b of randomBytes(20)) if (b < 224 && code.length < 14) code += letters[b % 56];
  run("INSERT OR IGNORE INTO checks (reference_id, code) VALUES (?, ?)", id, code);
  return one<{ code: string }>("SELECT code FROM checks WHERE reference_id = ?", id)!.code;
}
/** What is drawn at the bottom right. `as` shows how it would look signed by this person, before it is. */
export function proofOf(id: number, as?: User): Proof {
  const link = `${address()}/check/${codeFor(id)}`;
  const row = one<Row & { name: string; day: string }>("SELECT s.id, s.picture, s.width, s.height, d.name, d.day FROM signed d JOIN signatures s ON s.id = d.signature_id WHERE d.reference_id = ?", id);
  if (row) return { link, sign: { name: row.name, day: row.day, picture: Buffer.from(row.picture), width: row.width, height: row.height } };
  const own = as && current(as);
  return { link, sign: own ? { name: as.name, day: today(), picture: Buffer.from(own.picture), width: own.width, height: own.height } : undefined };
}

export type Checked = { what: "invoice" | "quotation" | "receipt"; number: string; date: string; amount: number; currency: string; cancelled: boolean; account: string; until: string; signed: { name: string; day: string } | null };
/** For anyone who scans the code. No client, no lines: the paper can be in any hands. */
export function checkPaper(code: string): Checked | null {
  if (!/^[A-Za-z0-9]{14}$/.test(code)) return null;
  const r = one<{ id: number; number: string; date: string; cancelled: string | null }>("SELECT r.id, r.number, r.date, r.cancelled FROM checks c JOIN reference_numbers r ON r.id = c.reference_id WHERE c.code = ?", code);
  if (!r) return null;
  const s = signedRow(r.id);
  const base = { number: r.number, date: r.date, cancelled: r.cancelled !== null, account: "", until: "", signed: s ? { name: s.name, day: s.day } : null };
  const i = one<{ total: number; currency: string; bank: string }>("SELECT total, currency, bank FROM invoices WHERE reference_id = ?", r.id);
  if (i) { const account = i.bank ? String((JSON.parse(i.bank) as { account?: string }).account ?? "") : ""; return { ...base, what: "invoice", amount: i.total, currency: i.currency, account: account.replace(/\W/g, "").slice(-4) }; }
  const q = one<{ total: number; currency: string; until: string }>("SELECT total, currency, until FROM quotes WHERE reference_id = ?", r.id);
  if (q) return { ...base, what: "quotation", amount: q.total, currency: q.currency, until: q.until };
  const p = one<{ amount: number | null; currency: string | null; paidOn: string | null }>("SELECT SUM(p.amount - p.tds - p.fee - p.other) AS amount, MIN(i.currency) AS currency, MIN(p.paid_on) AS paidOn FROM payments p JOIN invoices i ON i.reference_id = p.invoice_ref WHERE p.receipt_id = ?", r.id);
  // A removed payment has no rows any more. Its receipt is cancelled then.
  return { ...base, what: "receipt", date: p?.paidOn ?? r.date, amount: p?.amount ?? 0, currency: p?.currency ?? "NPR", cancelled: base.cancelled || !p?.amount };
}
