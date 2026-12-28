import "server-only";
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import QRCode from "qrcode";
import { all, one, run, together } from "@/lib/cms/db";

// The 6-digit codes of Google Authenticator and similar apps (RFC 6238)

const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const STEP = 30_000;

function toBase32(bytes: Buffer) {
  let bits = "";
  for (const b of bytes) bits += b.toString(2).padStart(8, "0");
  return bits.match(/.{1,5}/g)!.map((five) => letters[parseInt(five.padEnd(5, "0"), 2)]).join("");
}
function fromBase32(text: string) {
  const bits = [...text].map((c) => letters.indexOf(c).toString(2).padStart(5, "0")).join("");
  return Buffer.from(bits.match(/.{8}/g)!.map((byte) => parseInt(byte, 2)));
}
function codeAt(secret: string, step: number) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const mac = createHmac("sha1", fromBase32(secret)).update(counter).digest();
  const at = mac[19] & 15;
  return String((mac.readUInt32BE(at) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}
/** The step this code belongs to, or null. Allows a phone clock that is up to 30 seconds off. */
function stepOf(secret: string, code: string, after: number) {
  const now = Math.floor(Date.now() / STEP);
  for (const step of [now, now - 1, now + 1]) if (step > after && timingSafeEqual(Buffer.from(codeAt(secret, step)), Buffer.from(code))) return step;
  return null;
}
const digits = (value: unknown) => String(value ?? "").replace(/[\s-]/g, "");
const hash = (code: string) => createHash("sha256").update(code).digest("hex");

export const newSecret = () => toBase32(randomBytes(20));
export const qrPicture = async (email: string, secret: string) =>
  `data:image/svg+xml;base64,${Buffer.from(await QRCode.toString(`otpauth://totp/${encodeURIComponent(`Griffity Office:${email}`)}?secret=${secret}&issuer=${encodeURIComponent("Griffity Office")}`, { type: "svg", margin: 2 })).toString("base64")}`;

/** Turns the phone code on when the first code is right. Returns spare codes for when the phone is lost. */
export function turnOn(userId: number, code: unknown): string[] | null {
  const user = one<{ code_secret: string | null }>("SELECT code_secret FROM users WHERE id = ? AND code_on = 0", userId);
  const typed = digits(code);
  const step = user?.code_secret && /^\d{6}$/.test(typed) ? stepOf(user.code_secret, typed, 0) : null;
  if (step === null) return null;
  const spare = Array.from({ length: 8 }, () => `${String(randomInt(1e5)).padStart(5, "0")}-${String(randomInt(1e5)).padStart(5, "0")}`);
  together(() => {
    run("UPDATE users SET code_on = 1, code_step = ? WHERE id = ?", step, userId);
    run("DELETE FROM spare_codes WHERE user_id = ?", userId);
    for (const s of spare) run("INSERT INTO spare_codes (user_id, code) VALUES (?, ?)", userId, hash(digits(s)));
  });
  return spare;
}
export function turnOff(userId: number) {
  together(() => {
    run("UPDATE users SET code_on = 0, code_secret = NULL, code_step = 0 WHERE id = ?", userId);
    run("DELETE FROM spare_codes WHERE user_id = ?", userId);
  });
}

/** Checks a phone code or a spare code. Each one works once. */
export function checkCode(userId: number, code: unknown): "phone" | "spare" | null {
  const typed = digits(code);
  const user = one<{ code_secret: string | null; code_step: number }>("SELECT code_secret, code_step FROM users WHERE id = ? AND code_on = 1", userId);
  if (!user?.code_secret) return null;
  if (/^\d{6}$/.test(typed)) {
    const step = stepOf(user.code_secret, typed, user.code_step);
    return step !== null && Number(run("UPDATE users SET code_step = ? WHERE id = ? AND code_step < ?", step, userId, step).changes) === 1 ? "phone" : null;
  }
  return /^\d{10}$/.test(typed) && Number(run("DELETE FROM spare_codes WHERE user_id = ? AND code = ?", userId, hash(typed)).changes) === 1 ? "spare" : null;
}
export const spareLeft = (userId: number) => all("SELECT code FROM spare_codes WHERE user_id = ?", userId).length;
