import "server-only";
import { randomBytes } from "node:crypto";

const letters = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
/** Beside every QR code on a paper */
export const VERIFY = ["Scan to Verify", "Authenticity"];
/** For the QR code on a paper. 14 letters out of 56: nobody finds a paper by trying. */
export function newCode() {
  let code = "";
  while (code.length < 14) for (const b of randomBytes(20)) if (b < 224 && code.length < 14) code += letters[b % 56];
  return code;
}
