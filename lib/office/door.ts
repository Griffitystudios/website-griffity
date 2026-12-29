import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import QRCode from "qrcode";
import { generateAuthenticationOptions, generateRegistrationOptions, verifyAuthenticationResponse, verifyRegistrationResponse, type AuthenticationResponseJSON, type RegistrationResponseJSON } from "@simplewebauthn/server";
import { visitor, type User } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { log } from "@/lib/cms/db";
import { address } from "./address";
import { all, one, run, together } from "./db";
import { notify } from "./notices";
import { getSetting, saveDoor, text, type Door } from "./settings";
import { checkIn, checkOut, getMembers, keepsAttendance, now, powers, todayOf, undoCheckOut } from "./team";

// Attendance that nobody can do for someone else. To check in at the office a person needs three things together:
// to stand at the door (the code there changes every 10 seconds), their own phone (one each, approved by HR),
// and their own finger or face (the phone checks it, and signs a question that works once).

const hash = (value: string) => createHash("sha256").update(value).digest("hex");
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const random = () => randomBytes(32).toString("base64url");
const picture = async (value: string) => `data:image/svg+xml;base64,${Buffer.from(await QRCode.toString(value, { type: "svg", margin: 1 })).toString("base64")}`;

const site = () => new URL(address());
/** One name for the test site and the real one, so phones stay registered when the website moves */
const owner = () => (/(^|\.)griffitystudios\.com$/.test(site().hostname) ? "griffitystudios.com" : site().hostname);
const origins = () => [site().origin];
const cookie = (name: string, days: number) => ({ httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: days * 86_400, ...(name === DEVICE && owner() === "griffitystudios.com" && { domain: "griffitystudios.com" }) });
const DEVICE = "griffity_phone";
const SCREEN = "griffity_door";

export const strict = () => getSetting("door").on;

// ----- Networks -----

/** Phones on one Wi-Fi share the first half of a long address, and the whole of a short one */
export function network(ip: string) {
  const plain = ip.replace(/^::ffff:/i, "");
  if (!plain.includes(":")) return plain;
  const [head, tail = ""] = plain.toLowerCase().split("::");
  const a = head ? head.split(":") : [], b = tail ? tail.split(":") : [];
  return `${[...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill("0"), ...b].slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "")).join(":")}::/64`;
}
async function atOffice(door: Door) {
  if (!door.wifi) return;
  const here = network(await visitor());
  if (!door.networks.some((n) => n.address === here)) throw new Problem("Connect this phone to the office Wi-Fi, then scan the code again.");
}

// ----- The screen at the door -----

const SLICE = 10_000;
const codeAt = (key: string, slice: number) => createHmac("sha256", key).update(String(slice)).digest("base64url").slice(0, 16);

export async function isScreen() {
  const mine = (await cookies()).get(SCREEN)?.value;
  const { screen } = getSetting("door");
  return Boolean(mine && screen && same(hash(mine), screen));
}
export async function doorPicture() {
  const { key } = getSetting("door");
  const slice = Math.floor(Date.now() / SLICE);
  return { picture: await picture(`${address()}/office/scan?d=${slice}.${codeAt(key, slice)}`), next: (slice + 1) * SLICE - Date.now() };
}
export const pairLinkWorks = (link: string) => { const d = getSetting("door"); return Boolean(d.pair && d.pairUntil > Date.now() && same(hash(link), d.pair)); };
export async function pairScreen(link: string) {
  const door = getSetting("door");
  if (!pairLinkWorks(link)) throw new Problem("This link was used already, or is too old. Make a new one in Work rules.");
  const mine = random();
  saveDoor({ ...door, pair: "", pairUntil: 0, screen: hash(mine), key: random() }, "Door screen");
  (await cookies()).set(SCREEN, mine, cookie(SCREEN, 400));
  log("Door screen", "Was set up");
}

// ----- Settings -----

export type DoorView = { on: boolean; wifi: boolean; networks: Door["networks"]; screen: boolean; here: string; phones: number; people: number };
export async function doorView(): Promise<DoorView> {
  const d = getSetting("door");
  const keeps = getMembers().filter((m) => m.active && m.checksIn && m.level > 0);
  const ready = new Set(all<{ user_id: number }>("SELECT user_id FROM phones WHERE state = 'approved'").map((p) => p.user_id));
  return { on: d.on, wifi: d.wifi, networks: d.networks, screen: Boolean(d.screen), here: network(await visitor()), phones: keeps.filter((m) => ready.has(m.id)).length, people: keeps.length };
}
export function newPairLink(by: string) {
  const link = random();
  saveDoor({ ...getSetting("door"), pair: hash(link), pairUntil: Date.now() + 60 * 60_000 }, by);
  return `${address()}/door/pair?k=${link}`;
}
export async function setDoor(input: { on: boolean; wifi: boolean; addHere?: string; remove?: string }, by: string) {
  const door = getSetting("door");
  let networks = door.networks;
  if (input.remove) networks = networks.filter((n) => n.address !== input.remove);
  if (input.addHere !== undefined) {
    const here = network(await visitor());
    if (here === "unknown") throw new Problem("The network could not be read.");
    networks = [...networks.filter((n) => n.address !== here), { address: here, name: text(input.addHere, "Name", 60) || "Office" }];
  }
  if (input.on && !door.screen) throw new Problem("Set up the screen at the door first.");
  if (input.wifi && !networks.length) throw new Problem("Add the office Wi-Fi first.");
  saveDoor({ ...door, on: input.on === true, wifi: input.wifi === true, networks }, by);
  if (input.on !== door.on) log(by, input.on ? "Turned on attendance with the door code" : "Turned off attendance with the door code");
  else log(by, "Changed the attendance rules");
}

// ----- Everyone's own phone -----

type PhoneRow = { id: number; user_id: number; credential: string; public_key: string; counter: number; name: string; device: string; state: string; at: number; used_at: number | null };
const phonesOf = (user: number) => all<PhoneRow>("SELECT * FROM phones WHERE user_id = ? ORDER BY id DESC", user);
/** Four digits on the phone. HR types them to approve, so the phone has to be there. */
const digits = (credential: string) => String(parseInt(hash(`digits ${credential}`).slice(0, 12), 16) % 10_000).padStart(4, "0");
export type MyPhone = { state: "none" | "waiting" | "approved"; name: string; digits: string; here: boolean };
export async function myPhone(user: User): Promise<MyPhone> {
  const list = phonesOf(user.id);
  const device = hash((await cookies()).get(DEVICE)?.value ?? "");
  const mine = list.find((p) => p.state === "waiting" && p.device === device) ?? list.find((p) => p.state === "approved") ?? list[0];
  if (!mine) return { state: "none", name: "", digits: "", here: false };
  return { state: mine.state as "waiting", name: mine.name, digits: mine.state === "waiting" && mine.device === device ? digits(mine.credential) : "", here: mine.device === device };
}

const clean = () => run("DELETE FROM scans WHERE until < ?", Date.now() - 86_400_000);
function ticket(kind: string, user: User, seconds: number, note = "") {
  clean();
  const id = random();
  run("INSERT INTO scans (id, kind, user_id, until, note) VALUES (?, ?, ?, ?, ?)", id, kind, user.id, Date.now() + seconds * 1000, note);
  return id;
}
type Ticket = { id: string; kind: string; user_id: number; until: number; used: number; note: string };
/** Every ticket works once, for one person, for a short time */
const useTicket = (id: string, kinds: string[], user: User) => {
  const t = one<Ticket>("SELECT * FROM scans WHERE id = ?", String(id));
  if (!t || !kinds.includes(t.kind) || t.user_id !== user.id || t.until < Date.now() || !run("UPDATE scans SET used = 1 WHERE id = ? AND used = 0", t.id).changes) throw new Problem("This took too long. Scan the code again.");
  return t;
};
const bytes = (id: string) => new Uint8Array(Buffer.from(id, "base64url"));

export async function startPhone(user: User) {
  const id = ticket("register", user, 300);
  const device = (await cookies()).get(DEVICE)?.value;
  const other = device && one<{ user_id: number }>("SELECT user_id FROM phones WHERE device = ? AND user_id <> ?", hash(device), user.id);
  if (other) throw new Problem("This phone is registered to someone else. Everyone needs their own phone.");
  return { ticket: id, options: await generateRegistrationOptions({ rpName: "Griffity office", rpID: owner(), userName: user.email, userDisplayName: user.name, userID: new Uint8Array(createHash("sha256").update(`griffity ${user.id}`).digest()), challenge: bytes(id), attestationType: "none", authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "discouraged" }, excludeCredentials: phonesOf(user.id).filter((p) => p.state === "approved").map((p) => ({ id: p.credential })) }) };
}
export async function finishPhone(user: User, id: string, response: RegistrationResponseJSON, agent: string) {
  const t = useTicket(id, ["register"], user);
  const checked = await verifyRegistrationResponse({ response, expectedChallenge: t.id, expectedOrigin: origins(), expectedRPID: owner(), requireUserVerification: true }).catch(() => null);
  if (!checked?.verified) throw new Problem("The phone could not be registered. Please try again.");
  const jar = await cookies();
  const device = jar.get(DEVICE)?.value ?? random();
  const { credential } = checked.registrationInfo;
  const name = /iPhone/.test(agent) ? "iPhone" : /iPad/.test(agent) ? "iPad" : /Android/.test(agent) ? `Android phone${/Android [^;]+; ([^;)]+)/.exec(agent)?.[1] ? ` (${/Android [^;]+; ([^;)]+)/.exec(agent)![1].slice(0, 40)})` : ""}` : /Macintosh/.test(agent) ? "Mac" : "Computer";
  together(() => {
    if (one("SELECT 1 FROM phones WHERE device = ? AND user_id <> ?", hash(device), user.id)) throw new Problem("This phone is registered to someone else. Everyone needs their own phone.");
    run("DELETE FROM phones WHERE user_id = ? AND (state = 'waiting' OR device = ?)", user.id, hash(device));
    run("INSERT INTO phones (user_id, credential, public_key, counter, name, device, at) VALUES (?, ?, ?, ?, ?, ?, ?)", user.id, credential.id, Buffer.from(credential.publicKey).toString("base64"), credential.counter, name, hash(device), Date.now());
  });
  jar.set(DEVICE, device, cookie(DEVICE, 400));
  log(user.name, `Asked to use a phone for attendance: ${name}`);
  const heads = getMembers().filter((m) => m.active && m.id !== user.id && m.level >= 3).map((m) => m.id);
  notify(heads, user.id, `${user.name} wants to use a new phone for attendance`, "/office/staff");
}

export type PhoneView = { id: number; person: string; name: string; state: string; at: number; usedAt: number | null };
export function listPhones(user: User): PhoneView[] {
  const members = getMembers();
  const { leads } = powers(user);
  return all<PhoneRow>("SELECT * FROM phones ORDER BY state = 'waiting' DESC, id DESC").flatMap((p) => {
    const m = members.find((x) => x.id === p.user_id);
    return m?.active && leads(m) ? [{ id: p.id, person: m.name, name: p.name, state: p.state, at: p.at, usedAt: p.used_at }] : [];
  });
}
function led(user: User, id: number) {
  const p = one<PhoneRow>("SELECT * FROM phones WHERE id = ?", id);
  const m = p && getMembers().find((x) => x.id === p.user_id);
  if (!p || !m || !powers(user).leads(m)) throw new Problem(p?.user_id === user.id ? "Someone else has to approve your phone." : "Your role does not allow this.");
  return { p, m };
}
export function approvePhone(user: User, id: number, typed: string) {
  const { p, m } = led(user, id);
  if (p.state !== "waiting") throw new Problem("This phone was approved already.");
  if (!same(String(typed).trim().padEnd(4).slice(0, 5), digits(p.credential))) throw new Problem("These are not the four numbers on the phone.");
  together(() => {
    run("DELETE FROM phones WHERE user_id = ? AND id <> ?", p.user_id, p.id); // one phone each
    run("UPDATE phones SET state = 'approved', answered_by = ? WHERE id = ?", user.name, p.id);
  });
  log(user.name, `Approved the phone of ${m.name}: ${p.name}`);
  notify([m.id], user.id, "Your phone is approved. You can check in with it now.", "/office/phone");
}
export function removePhone(user: User, id: number) {
  const { p, m } = led(user, id);
  run("DELETE FROM phones WHERE id = ?", p.id);
  log(user.name, `Removed the phone of ${m.name}: ${p.name}`);
}

// ----- Checking in and out -----

export type Step = "in" | "out" | "back";
export const stepOf = (user: User): Step => { const row = todayOf(user); return !row ? "in" : row.went ? "back" : "out"; };
export const homeToday = (user: User) => Boolean(one("SELECT 1 FROM leaves l JOIN leave_kinds k ON k.id = l.kind_id WHERE l.user_id = ? AND l.state = 'approved' AND k.home = 1 AND ? BETWEEN l.first AND l.last", user.id, now().day));
export const finishedToday = (user: User) => all<{ title: string }>("SELECT title FROM tasks WHERE assignee_id = ? AND state = 'done' AND done_at >= ? ORDER BY done_at LIMIT 12", user.id, Date.parse(`${now().day}T00:00:00+05:45`)).map((t) => t.title);

async function question(user: User, id: string) {
  const device = hash((await cookies()).get(DEVICE)?.value ?? "");
  const phones = phonesOf(user.id);
  const phone = phones.find((p) => p.state === "approved");
  if (!phone) throw new Problem(phones.length ? "HR has not approved your phone yet." : "Register this phone first.");
  if (phone.device !== device) throw new Problem("This is not your registered phone, or you use another browser on it. Open the code in the browser you registered with, or register again.");
  return generateAuthenticationOptions({ rpID: owner(), challenge: bytes(id), userVerification: "required", allowCredentials: [{ id: phone.credential, transports: ["internal"] }] });
}

/** Someone scanned the code at the door */
export async function scanDoor(user: User, code: string) {
  if (!keepsAttendance(user)) throw new Problem("You do not need to check in.");
  const door = getSetting("door");
  if (!door.on || !door.key) throw new Problem("Attendance with the door code is not turned on.");
  const slice = Math.floor(Date.now() / SLICE);
  const [when, mark = ""] = String(code).split(".");
  if (![slice, slice - 1].includes(Number(when)) || !same(mark, codeAt(door.key, Number(when)))) throw new Problem("This code is too old. Scan the one on the screen again.");
  await atOffice(door);
  const id = ticket("door", user, 90);
  return { ticket: id, options: await question(user, id), step: stepOf(user) };
}

/** From home: a code on their own computer, or straight on their phone */
export async function startHome(user: User, note: string) {
  if (!strict()) throw new Problem("Use the buttons to check in.");
  if (!keepsAttendance(user)) throw new Problem("You do not need to check in.");
  const row = todayOf(user);
  if (row ? row.place !== "home" : !homeToday(user)) throw new Problem(row ? "You checked in at the office today, so check out there too." : "You have no approved day from home today. Ask for it under Leave.");
  const wrote = String(note ?? "").trim().slice(0, 1000);
  if (row && !row.went && wrote.length < 5) throw new Problem("Write in a few words what you did today.");
  const id = ticket("home", user, 180, wrote);
  const { here } = await myPhone(user);
  return { ticket: id, options: here ? await question(user, id) : null, picture: here ? "" : await picture(`${address()}/office/scan?h=${id}`) };
}
/** The phone opened the code from the computer of the same person */
export async function scanHome(user: User, id: string) {
  const t = one<Ticket>("SELECT * FROM scans WHERE id = ?", String(id));
  if (!t || t.kind !== "home" || t.used || t.until < Date.now()) throw new Problem("This code is too old. Make a new one on your computer.");
  if (t.user_id !== user.id) throw new Problem("This code belongs to someone else.");
  return { ticket: t.id, options: await question(user, t.id), step: stepOf(user) };
}
export const homeDone = (user: User, id: string) => one<{ used: number }>("SELECT used FROM scans WHERE id = ? AND user_id = ?", String(id), user.id)?.used === 2;

/** The phone checked the finger or face and signed our question */
export async function finishScan(user: User, id: string, response: AuthenticationResponseJSON, step: Step) {
  const t = useTicket(id, ["door", "home"], user);
  const phone = phonesOf(user.id).find((p) => p.state === "approved" && p.credential === response?.id);
  if (!phone || phone.device !== hash((await cookies()).get(DEVICE)?.value ?? "")) throw new Problem("This is not your registered phone.");
  const checked = await verifyAuthenticationResponse({ response, expectedChallenge: t.id, expectedOrigin: origins(), expectedRPID: owner(), requireUserVerification: true, credential: { id: phone.credential, publicKey: new Uint8Array(Buffer.from(phone.public_key, "base64")), counter: phone.counter } }).catch(() => null);
  if (!checked?.verified) throw new Problem("Your phone could not be checked. Scan the code again.");
  if (step !== stepOf(user)) throw new Problem("Something changed in the meantime. Scan the code again.");
  if (t.kind === "home") {
    const row = todayOf(user);
    if (row ? row.place !== "home" : !homeToday(user)) throw new Problem("You have no approved day from home today.");
  }
  if (step === "in") checkIn(user, t.kind === "home" ? "home" : "office", t.kind);
  else if (step === "out") checkOut(user, t.note);
  else undoCheckOut(user);
  run("UPDATE phones SET counter = ?, used_at = ? WHERE id = ?", checked.authenticationInfo.newCounter, Date.now(), phone.id);
  run("UPDATE scans SET used = 2 WHERE id = ?", t.id);
  return now().time;
}
