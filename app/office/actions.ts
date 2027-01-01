"use server";

import { draftMode, headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { endOtherSessions, endSession, forgetTries, currentUser, hashPassword, levelOf, limit, linkOwner, mainAdmin, mustBeAllowed, passwordLink, samePassword, startSession, usesWebsite, visitor, waitingUser, type User } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { all, log, one, run, together } from "@/lib/cms/db";
import { listMedia, removeMedia, type Media } from "@/lib/cms/media";
import { getPage, sections, type Permissions, type SectionKey } from "@/lib/cms/schema";
import { checkCode, newSecret, qrPicture, turnOff, turnOn } from "@/lib/admin/phone-code";
import { deleteDownload, saveDownload, shareDownload, type DownloadInput } from "@/lib/office/downloads";
import { cancelReference, changeReference, makeReference, previewReference, type ReferenceInput } from "@/lib/office/references";
import { cancelDoc, chatDoc, chatWords, deleteDoc, emailDoc, finishDoc, getDoc, newBoard, newLetter as makeLetter, newMinutes, newVersion, saveDoc, shareDoc, signDoc, unsignDoc } from "@/lib/office/docs";
import { cancelCode, dropCodeFile, saveCode, type CodeInput } from "@/lib/office/custom-codes";
import type { DocInput, Kind } from "@/lib/office/doc-words";
import { removeClient, saveClient, type ClientInput } from "@/lib/office/work";
import { changeInbox, clientFrom, deleteInbox } from "@/lib/office/inbox";
import { dropShelf, saveShelf, type ShelfInput } from "@/lib/office/shelf";
import type { InboxKind } from "@/lib/office/inbox-words";
import { address } from "@/lib/office/address";
import { cancelInvoice, makeBill, makeInvoice, getReceipt, makeReceipt, payBill, receivePayment, removeBill, removePayment, removeVendor, saveVendor, type BillInput, type InvoiceInput, type PaymentInput, type ReceiveInput, type VendorInput } from "@/lib/office/money";
import { bankRate } from "@/lib/office/rates";
import { askCopy, attachDownload, confirmCopy, deleteDraft, detach, removeTemplate, saveDraft, saveTemplate, sendEmail, useAgain, type EmailInput } from "@/lib/office/emails";
import { saveBank, type BankInput } from "@/lib/office/banks";
import { recipients, removeSender, savePasswordOfMailbox, saveSender, type SenderInput, type State } from "@/lib/office/mailer";
import { openChat, sendInvoice, sendReceipt, type ChatInput, type SendInput } from "@/lib/office/send";
import { dropSignature, needSignature, previewOf, removeSignature, saveSignature, signPaper, unsignPaper } from "@/lib/office/sign";
import { answerQuote, cancelQuote, makeQuote, type QuoteInput } from "@/lib/office/quotes";
import { addCheck, addComment, askClient, giveProject, leaveProject, moveTask, removeComment, removeFile, removeMilestone, removeProject, removeTask, saveMilestone, saveProject, saveTask, setCheck, shareProjectFile, taskMore, type MilestoneInput, type ProjectInput, type TaskInput } from "@/lib/office/projects";
import { confirmDate, setDates, setMode, setStarted, setYear } from "@/lib/festivals/show";
import type { Mode as FestivalMode } from "@/lib/festivals/dates";
import { markSeen } from "@/lib/office/notices";
import { answerMeeting, removeMeeting, saveMeeting, writeDecided, type MeetingInput } from "@/lib/office/calendar";
import { forget, syncSoon } from "@/lib/office/google";
import { approvePhone, finishPhone, finishScan, homeDone, newPairLink, pairScreen, removePhone, setDoor, startHome, startPhone, strict, type Step } from "@/lib/office/door";
import { answerMachine, savePins } from "@/lib/office/machine";
import type { AuthenticationResponseJSON, RegistrationResponseJSON } from "@simplewebauthn/server";
import { moveAsset, removeAsset, saveAsset } from "@/lib/office/assets";
import type { AssetInput, AssetMove } from "@/lib/office/asset-words";
import { saveRecord, removeRecord } from "@/lib/office/records";
import { savePortalLogin, setPortalActive } from "@/lib/office/portal";
import { getDepartments, saveDepartment, saveHours, saveMaintenance, saveLetterhead, saveMail, savePaper, savePayRules, saveSecurity, saveType, saveVat, type Hours, type Letterhead, type Paper, type PayRules, type Vat } from "@/lib/office/settings";
import { addAdvance, approveMonth, festivalBonus, payMonth, payUser, removeAdvance, removeSalary, reopenMonth, saveSalary, saveSlip, type SalaryInput, type SlipForm } from "@/lib/office/payroll";
import { askLeave, checkIn, checkOut, correctDay, decideLeave, forgetStaff, hasRecords, previewLeave, removeHoliday, saveHoliday, saveKind, saveStaff, takeBackLeave, undoCheckOut, type LeaveInput, type StaffInput } from "@/lib/office/team";
import { deleteItem, getVersion, hideItem, orderItems, saveItem, savePage, setOnHome, type Item, type Mode, type PageRow } from "@/lib/cms/store";
import { emailAddress, escapeHtml, sendFormMail } from "@/lib/form-security";

// Every action checks who is asking before it does anything.

type Result<T> = { ok: true; value: T } | { ok: false; error: string };
async function safely<T>(work: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, value: await work() };
  } catch (error) {
    if (error instanceof Problem) return { ok: false, error: error.message };
    console.error("Admin panel:", error);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}
const word = (value: unknown, label: string, max = 100) => {
  const text = typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
  if (!text) throw new Problem(`${label} is empty.`);
  if (text.length > max) throw new Problem(`${label} is too long.`);
  return text;
};
const email = (value: unknown) => {
  try {
    return emailAddress(value).toLowerCase();
  } catch {
    throw new Problem("This is not a correct email address.");
  }
};
/** Names appear in the history, so two people cannot have the same one. */
const freeName = (name: string, id: number) => {
  if (one("SELECT id FROM users WHERE name = ? COLLATE NOCASE AND id <> ?", name, id)) throw new Problem("Someone already has this name. Add a last name.");
  return name;
};
const key = (value: unknown) => {
  if (!sections.some((s) => s.key === value)) throw new Problem("Unknown part of the website.");
  return value as SectionKey;
};

// ----- Signing in -----

export async function signIn(_: unknown, form: FormData): Promise<{ error: string } | null> {
  const result = await safely(async () => {
    const address = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 254);
    const from = await visitor();
    limit(`ip:${from}`, 30, 15);
    limit(`login:${from}:${address}`, 6, 15);
    const user = one<{ id: number; name: string; password: string | null; active: number }>("SELECT id, name, password, active FROM users WHERE email = ?", address);
    const right = await samePassword(String(form.get("password") ?? ""), user?.password ?? null);
    if (!user || !right || !user.active) throw new Problem("The email or password is not right.");
    forgetTries(`login:${from}:${address}`);
    const done = await startSession(user.id);
    if (done) log(user.name, "Signed in");
    return done;
  });
  if (!result.ok) return { error: result.error };
  redirect(result.value ? "/office" : "/office/login/code");
}

export async function typeCode(_: unknown, form: FormData): Promise<{ error: string } | null> {
  const result = await safely(async () => {
    const user = await waitingUser();
    if (!user) return false;
    limit(`code:${user.id}`, 8, 15);
    const kind = checkCode(user.id, form.get("code"));
    if (!kind) throw new Problem("This code is not right. Wait for the next one and try again.");
    forgetTries(`code:${user.id}`);
    await startSession(user.id, true);
    log(user.name, kind === "spare" ? "Signed in with a spare code" : "Signed in");
    return true;
  });
  if (!result.ok) return { error: result.error };
  redirect(result.value ? "/office" : "/office/login");
}

// The phone code can be set up before anything else is allowed, so these do not use mustBeAllowed
export async function startPhoneCode(password: string) {
  return safely(async () => {
    const user = await currentUser();
    if (!user) throw new Problem("You are signed out. Sign in again.");
    if (user.codeOn) throw new Problem("Your phone code is already on.");
    limit(`change:${user.id}`, 8, 15);
    if (!(await samePassword(String(password), one<{ password: string }>("SELECT password FROM users WHERE id = ?", user.id)!.password))) throw new Problem("Your password is not right.");
    const secret = newSecret();
    run("UPDATE users SET code_secret = ? WHERE id = ? AND code_on = 0", secret, user.id);
    return { secret, picture: await qrPicture(user.email, secret) };
  });
}
export async function finishPhoneCode(code: string) {
  return safely(async () => {
    const user = await currentUser();
    if (!user) throw new Problem("You are signed out. Sign in again.");
    limit(`setup:${user.id}`, 10, 15);
    const spare = turnOn(user.id, code);
    if (!spare) throw new Problem("This code is not right. Wait for the next one and try again.");
    await endOtherSessions(user.id, true);
    log(user.name, "Turned on their phone code");
    return spare;
  });
}
export async function stopPhoneCode(password: string) {
  return safely(async () => {
    const user = await mustBeAllowed(null);
    limit(`change:${user.id}`, 8, 15);
    if (!(await samePassword(String(password), one<{ password: string }>("SELECT password FROM users WHERE id = ?", user.id)!.password))) throw new Problem("Your password is not right.");
    turnOff(user.id);
    log(user.name, "Turned off their phone code");
  });
}

export async function signOut() {
  (await draftMode()).disable();
  await endSession();
  redirect("/office/login");
}

export async function choosePassword(_: unknown, form: FormData): Promise<{ error: string } | null> {
  const result = await safely(async () => {
    limit(`link:${await visitor()}`, 20, 15);
    const owner = linkOwner(String(form.get("token") ?? ""));
    if (!owner) throw new Problem("This link is old or already used. Ask an admin for a new one.");
    const password = String(form.get("password") ?? "");
    if (password !== form.get("again")) throw new Problem("The two passwords are not the same.");
    const hashed = await hashPassword(password);
    together(() => {
      run("UPDATE users SET password = ? WHERE id = ?", hashed, owner.id);
      run("DELETE FROM password_links WHERE user_id = ?", owner.id);
      run("DELETE FROM sessions WHERE user_id = ?", owner.id);
    });
    const done = await startSession(owner.id);
    log(owner.name, "Chose a new password");
    return done;
  });
  if (!result.ok) return { error: result.error };
  redirect(result.value ? "/office" : "/office/login/code");
}

export async function changeAccount(input: { name: string; current: string; password: string; again: string }) {
  return safely(async () => {
    const user = await mustBeAllowed(null);
    run("UPDATE users SET name = ? WHERE id = ?", freeName(word(input.name, "Your name"), user.id), user.id);
    if (!input.password) return "Saved.";
    limit(`change:${user.id}`, 8, 15);
    const stored = one<{ password: string }>("SELECT password FROM users WHERE id = ?", user.id)!.password;
    if (!(await samePassword(String(input.current), stored))) throw new Problem("Your current password is not right.");
    if (input.password !== input.again) throw new Problem("The two new passwords are not the same.");
    run("UPDATE users SET password = ? WHERE id = ?", await hashPassword(input.password), user.id);
    await endOtherSessions(user.id, true);
    log(user.name, "Changed their password");
    return "Saved. You are signed out on all other devices.";
  });
}

// ----- Content -----

const levelFor = (mode: Mode) => (mode === "publish" ? 2 : 1);
const modeOf = (value: unknown): Mode => (value === "publish" || value === "review" ? value : "draft");

export async function saveContent(collection: string, id: number | null, data: unknown, slug: string, wanted: Mode, seen: number): Promise<Result<Item>> {
  return safely(async () => {
    const mode = modeOf(wanted);
    const user = await mustBeAllowed(key(collection), levelFor(mode));
    return saveItem(collection, id, data, String(slug ?? ""), mode, seen, user.name);
  });
}
export async function hideContent(collection: string, id: number) {
  return safely(async () => hideItem(collection, id, (await mustBeAllowed(key(collection), 2)).name));
}
export async function deleteContent(collection: string, id: number) {
  return safely(async () => {
    const section = key(collection);
    const user = await mustBeAllowed(section, 1);
    const item = one<{ live: string | null; updated_by: string }>("SELECT live, updated_by FROM items WHERE id = ? AND collection = ?", id, section);
    // People who write drafts can throw away their own, as long as nobody published it
    if (levelOf(user, section) < 3 && !(item && !item.live && item.updated_by === user.name)) throw new Problem("Your role does not allow this.");
    deleteItem(section, id, user.name);
  });
}
export async function orderContent(collection: string, ids: number[]) {
  return safely(async () => orderItems(collection, ids.map(Number).slice(0, 2000), (await mustBeAllowed(key(collection), 2)).name));
}
export async function onHomepage(collection: string, id: number, on: boolean) {
  return safely(async () => setOnHome(key(collection), id, on === true, (await mustBeAllowed(key(collection), 2)).name));
}
export async function savePageContent(page: string, data: unknown, wanted: Mode, seen: number): Promise<Result<PageRow>> {
  return safely(async () => {
    const mode = modeOf(wanted);
    const found = getPage(page);
    if (!found) throw new Problem("Unknown page.");
    return savePage(page, data, mode, seen, (await mustBeAllowed(found.section, levelFor(mode))).name);
  });
}
export async function openVersion(target: { collection?: string; page?: string; id?: number }, version: number) {
  return safely(async () => {
    const section = target.page ? getPage(target.page)?.section : key(target.collection);
    if (!section) throw new Problem("Unknown page.");
    await mustBeAllowed(section, 1);
    if (!target.page && !one("SELECT id FROM items WHERE id = ? AND collection = ?", Number(target.id), section)) throw new Problem("This was deleted.");
    const data = getVersion(target.page ? `page:${target.page}` : `item:${Number(target.id)}`, version);
    if (!data) throw new Problem("This older version is no longer kept.");
    return data;
  });
}

// ----- Pictures and videos -----

export async function getMedia(): Promise<Result<Media[]>> {
  return safely(async () => {
    if (!usesWebsite(await mustBeAllowed(null))) throw new Problem("Your role does not allow this.");
    return listMedia();
  });
}
export async function deleteMedia(url: string) {
  return safely(async () => {
    const user = await mustBeAllowed("media", 3);
    await removeMedia(String(url));
    log(user.name, "Deleted a file from the library");
  });
}

// ----- People and roles. Admins only. -----

const departmentOf = (value: unknown) => (getDepartments().some((d) => d.id === Number(value)) ? Number(value) : null);

/** There must always be someone who can manage people. */
function keepOneAdmin() {
  if (!one("SELECT u.id FROM users u JOIN roles r ON r.id = u.role_id WHERE r.admin = 1 AND u.active = 1")) throw new Problem("At least one active admin is needed.");
}
/** The main super admin is only changed by themselves. */
function notMain(id: number, by: User) {
  if (id === mainAdmin() && id !== by.id) throw new Problem("This is the main super admin. Only they can change this account.");
}
function mayGive(role: number, by: User, id = -1) {
  const found = one<{ id: number; name: string; admin: number }>("SELECT id, name, admin FROM roles WHERE id = ?", role);
  if (!found) throw new Problem("Choose a role.");
  if (found.admin && by.id !== mainAdmin() && one<{ role_id: number }>("SELECT role_id FROM users WHERE id = ?", id)?.role_id !== found.id) throw new Problem("Only the main super admin can make someone else a super admin.");
  return found;
}
async function sendLink(to: { id: number; name: string; email: string }, by: User, isNew: boolean) {
  const link = address() + passwordLink(to.id);
  const text = isNew ? `${by.name} invited you to the Griffity Studios office.` : "Here is your link to choose a new password for the Griffity Studios office.";
  const sent = await sendFormMail(
    {
      fromName: "Griffity Studios",
      subject: isNew ? "Your invitation to the Griffity office" : "Choose a new password",
      text: `Hi ${to.name},\n\n${text}\n\nOpen this link to choose your password:\n${link}\n\nThe link works for 3 days, once. If you did not expect this email, ignore it.`,
      html: `<p>Hi ${escapeHtml(to.name)},</p><p>${escapeHtml(text)}</p><p><a href="${link}">Choose your password</a></p><p>The link works for 3 days, once. If you did not expect this email, ignore it.</p>`,
    },
    process.env.SENDER_MAIL,
    to.email
  ).then(() => true, (error) => (console.error("Invitation email failed:", error), false));
  return { link, sent };
}

export async function addPerson(input: { name: string; email: string; role: number; department: number | null }) {
  return safely(async () => {
    const admin = await mustBeAllowed("admin");
    const person = { name: freeName(word(input.name, "The name"), -1), email: email(input.email) };
    if (one("SELECT id FROM users WHERE email = ?", person.email)) throw new Problem("Someone already uses this email.");
    const role = mayGive(Number(input.role), admin);
    const id = Number(run("INSERT INTO users (name, email, role_id, department_id, created_at) VALUES (?, ?, ?, ?, ?)", person.name, person.email, role.id, departmentOf(input.department), Date.now()).lastInsertRowid);
    log(admin.name, `Invited ${person.name} as ${role.name}`);
    return sendLink({ id, ...person }, admin, true);
  });
}
export async function changePerson(id: number, input: { name: string; email: string; role: number; department: number | null; active: boolean }) {
  return safely(async () => {
    const admin = await mustBeAllowed("admin");
    const person = { name: freeName(word(input.name, "The name"), id), email: email(input.email) };
    if (id === admin.id && !input.active) throw new Problem("You cannot turn off your own account.");
    if (one("SELECT id FROM users WHERE email = ? AND id <> ?", person.email, id)) throw new Problem("Someone already uses this email.");
    notMain(id, admin);
    mayGive(Number(input.role), admin, id);
    together(() => {
      run("UPDATE users SET name = ?, email = ?, role_id = ?, department_id = ?, active = ? WHERE id = ?", person.name, person.email, Number(input.role), departmentOf(input.department), input.active ? 1 : 0, id);
      keepOneAdmin();
      if (!input.active) {
        run("DELETE FROM sessions WHERE user_id = ?", id);
        run("DELETE FROM password_links WHERE user_id = ?", id);
      }
      log(admin.name, `Changed the account of ${person.name}`);
    });
  });
}
export async function newPasswordLink(id: number) {
  return safely(async () => {
    const admin = await mustBeAllowed("admin");
    const person = one<{ id: number; name: string; email: string; password: string | null }>("SELECT id, name, email, password FROM users WHERE id = ? AND active = 1", id);
    if (!person) throw new Problem("Turn the account on first.");
    notMain(id, admin);
    log(admin.name, `Made a password link for ${person.name}`);
    return sendLink(person, admin, !person.password);
  });
}
/** For someone who lost their phone and their spare codes. */
export async function removePhoneCode(id: number) {
  return safely(async () => {
    const admin = await mustBeAllowed("admin");
    const person = one<{ name: string }>("SELECT name FROM users WHERE id = ?", id);
    if (!person) return;
    notMain(id, admin);
    turnOff(id);
    run("DELETE FROM sessions WHERE user_id = ? AND ? <> ?", id, id, admin.id);
    log(admin.name, `Turned off the phone code of ${person.name}`);
  });
}
export async function removePerson(id: number) {
  return safely(async () => {
    const admin = await mustBeAllowed("admin");
    if (id === admin.id) throw new Problem("You cannot remove yourself.");
    notMain(id, admin);
    if (hasRecords(id)) throw new Problem("This person has attendance, leave or reference numbers. Untick “Can sign in” instead, so those records stay.");
    together(() => {
      const person = one<{ name: string }>("SELECT name FROM users WHERE id = ?", id);
      run("DELETE FROM users WHERE id = ?", id);
      keepOneAdmin();
      if (person) log(admin.name, `Removed ${person.name}`);
    });
    forgetStaff(id);
    dropSignature(id);
  });
}

export async function saveRole(id: number | null, input: { name: string; about: string; permissions: Permissions }) {
  return safely(async () => {
    const admin = await mustBeAllowed("admin");
    const name = word(input.name, "The name", 40);
    const about = String(input.about ?? "").replace(/\s+/g, " ").trim().slice(0, 160);
    const permissions = JSON.stringify(Object.fromEntries(sections.map((s) => [s.key, [0, 1, 2, 3].includes(Number(input.permissions?.[s.key])) ? Number(input.permissions[s.key]) : 0])));
    if (one("SELECT id FROM roles WHERE name = ? AND id <> ?", name, id ?? -1)) throw new Problem("There is already a role with this name.");
    if (id === null) run("INSERT INTO roles (name, about, permissions) VALUES (?, ?, ?)", name, about, permissions);
    else if (one<{ admin: number }>("SELECT admin FROM roles WHERE id = ?", id)?.admin) throw new Problem("The super admin role always has everything and cannot be changed.");
    else run("UPDATE roles SET name = ?, about = ?, permissions = ? WHERE id = ?", name, about, permissions, id);
    log(admin.name, `Saved the role ${name}`);
  });
}
export async function removeRole(id: number) {
  return safely(async () => {
    const admin = await mustBeAllowed("admin");
    const role = one<{ name: string; admin: number }>("SELECT name, admin FROM roles WHERE id = ?", id);
    if (!role) return;
    if (role.admin) throw new Problem("The super admin role cannot be removed.");
    const people = all<{ name: string }>("SELECT name FROM users WHERE role_id = ?", id);
    if (people.length) throw new Problem(`Give these people another role first: ${people.map((p) => p.name).join(", ")}.`);
    run("DELETE FROM roles WHERE id = ?", id);
    log(admin.name, `Removed the role ${role.name}`);
  });
}

// ----- Festivals. For people who may publish the homepage. -----

export async function festivalMode(key: string, mode: FestivalMode, until: string) {
  return safely(async () => setMode(key, mode, until, (await mustBeAllowed("pages", 2)).name));
}
export async function festivalDates(id: string, days: { from: string; to: string } | null) {
  return safely(async () => setDates(id, days, (await mustBeAllowed("pages", 2)).name));
}
export async function festivalDateRight(id: string) {
  return safely(async () => confirmDate(id, (await mustBeAllowed("pages", 2)).name));
}

export async function festivalYear(key: string, year: string) {
  return safely(async () => setYear(key, year, (await mustBeAllowed("pages", 2)).name));
}
export async function festivalStarted(year: string) {
  return safely(async () => setStarted(year, (await mustBeAllowed("pages", 2)).name));
}

// ----- Settings. Admins only. -----

export async function setMaintenance(input: { on: boolean; until: string; auto: boolean }) {
  return safely(async () => saveMaintenance(input, (await mustBeAllowed("admin")).name));
}
export async function setPaper(input: Paper) {
  return safely(async () => savePaper(input, (await mustBeAllowed("admin")).name));
}
export async function setVat(input: Vat) {
  return safely(async () => saveVat(input, (await mustBeAllowed("admin")).name));
}
export async function setCodeForAll(on: boolean) {
  return safely(async () => {
    const admin = await mustBeAllowed("admin");
    if (on && !admin.codeOn) throw new Problem("Turn on your own phone code first, in My account.");
    saveSecurity({ codeForAll: on === true }, admin.name);
  });
}
export async function setDepartment(id: number | null, input: { name: string; code: string; active: boolean; head: number | null }) {
  return safely(async () => saveDepartment(id, input, (await mustBeAllowed("admin")).name));
}
export async function setType(old: string | null, input: { name: string; code: string; active: boolean }) {
  return safely(async () => saveType(old, input, (await mustBeAllowed("admin")).name));
}

// ----- Reference numbers -----

export async function nextReference(input: Pick<ReferenceInput, "department" | "type" | "date">) {
  return safely(async () => previewReference(await mustBeAllowed("references"), input));
}
export async function newReference(input: ReferenceInput) {
  return safely(async () => makeReference(await mustBeAllowed("references"), input));
}
export async function editReference(id: number, input: Pick<ReferenceInput, "title" | "recipient" | "note">) {
  return safely(async () => changeReference(await mustBeAllowed("references"), Number(id), input));
}
export async function stopReference(id: number, reason: string) {
  return safely(async () => cancelReference(await mustBeAllowed("references"), Number(id), reason));
}

// ----- Letters and contracts -----

// Minutes can be written by anyone who was in the meeting, so docs.ts decides who may do what.
export async function startLetter(input: { template: string; day: string; values: Record<string, unknown> }) {
  return safely(async () => makeLetter(await mustBeAllowed(null), input));
}
export async function startPaper(kind: Kind, event: number | null) {
  return safely(async () => { const user = await mustBeAllowed(null); return kind === "board" ? newBoard(user) : newMinutes(user, event === null ? null : Number(event)); });
}
export async function savePaperDraft(id: number, input: DocInput) {
  return safely(async () => saveDoc(await mustBeAllowed(null), Number(id), input));
}
export async function finishPaper(id: number, sign: boolean) {
  return safely(async () => { finishDoc(await mustBeAllowed(null), Number(id), sign === true); return true; });
}
export async function newPaperVersion(id: number) {
  return safely(async () => newVersion(await mustBeAllowed(null), Number(id)));
}
export async function deletePaper(id: number) {
  return safely(async () => { deleteDoc(await mustBeAllowed(null), Number(id)); return true; });
}
export async function cancelPaper(id: number, reason: string) {
  return safely(async () => { cancelDoc(await mustBeAllowed(null), Number(id), reason); return true; });
}
export async function signPaperDoc(id: number) {
  return safely(async () => { signDoc(await mustBeAllowed(null), Number(id)); return true; });
}
export async function unsignPaperDoc(id: number) {
  return safely(async () => { unsignDoc(await mustBeAllowed(null), Number(id)); return true; });
}
export async function emailPaper(id: number) {
  return safely(async () => { const user = await mustBeAllowed("email"); limit(`send:${user.id}`, 60, 60); return emailDoc(user, Number(id)); });
}
export async function chatPaperWords(id: number) {
  return safely(async () => { const doc = getDoc(await mustBeAllowed(null), Number(id)); if (!doc?.mayWrite) throw new Problem("This paper was not found."); return chatWords(doc); });
}
export async function chatPaper(id: number, input: { phone: string; body: string }) {
  return safely(async () => { const user = await mustBeAllowed(null); limit(`send:${user.id}`, 60, 60); return chatDoc(user, Number(id), input); });
}
export async function sharePaper(id: number, on: boolean) {
  return safely(async () => { shareDoc(await mustBeAllowed(null), Number(id), on === true); return true; });
}
export async function setLetterhead(input: Letterhead) {
  return safely(async () => { saveLetterhead(input, (await mustBeAllowed("admin")).name); return true; });
}

// ----- Clients and projects -----

export async function saveClientRecord(id: number | null, input: ClientInput) {
  return safely(async () => saveClient(await mustBeAllowed("work"), id === null ? null : Number(id), input));
}
export async function dropClient(id: number) {
  return safely(async () => { removeClient(await mustBeAllowed("work", 3), Number(id)); return true; });
}
// ----- Invoices, bills and vendors -----

export async function newInvoice(input: InvoiceInput & { sign?: boolean }) {
  return safely(async () => { const user = await mustBeAllowed("money"); if (input.sign === true) needSignature(user); const made = makeInvoice(user, input); if (input.sign === true) signPaper(user, made.id); return made; });
}
export async function signThis(id: number) {
  return safely(async () => { signPaper(await mustBeAllowed("money"), Number(id)); return true; });
}
export async function unsignThis(id: number) {
  return safely(async () => { unsignPaper(await mustBeAllowed("money"), Number(id)); return true; });
}
/** Everyone has their own signature, so these need no permission. They only ever touch the signature of the person who asks. */
export async function previewSignature(form: FormData) {
  return safely(async () => { const user = await mustBeAllowed(null); limit(`signature:${user.id}`, 40, 60); return previewOf(form); });
}
export async function saveMySignature(form: FormData) {
  return safely(async () => { const user = await mustBeAllowed(null); limit(`signature:${user.id}`, 40, 60); await saveSignature(user, form); return true; });
}
export async function removeMySignature() {
  return safely(async () => { removeSignature(await mustBeAllowed(null)); return true; });
}
/** Saves the payment first. If the email fails, the payment and its receipt are still there. */
export async function payInvoice(id: number, input: ReceiveInput & { sign?: boolean }, to: string | null): Promise<Result<{ state: State | "none"; problem: string }>> {
  return safely(async () => {
    const user = await mustBeAllowed("money", 2);
    if (to !== null) recipients(to);
    if (input.sign === true) needSignature(user);
    const payment = receivePayment(user, Number(id), input);
    const receipt = getReceipt(user, payment)?.payment.receiptId;
    if (input.sign === true && receipt) signPaper(user, receipt);
    if (to === null) return { state: "none" as const, problem: "" };
    try {
      limit(`send:${user.id}`, 60, 60);
      return await sendReceipt(user, payment, `r-${input.key}`, to);
    } catch (error) {
      if (!(error instanceof Problem)) console.error("Receipt email:", error);
      return { state: "failed" as const, problem: error instanceof Problem ? error.message : "The email could not be made." };
    }
  });
}
export async function emailInvoice(id: number, input: SendInput) {
  return safely(async () => { const user = await mustBeAllowed("money"); limit(`send:${user.id}`, 60, 60); return sendInvoice(user, Number(id), input); });
}
export async function chatInvoice(id: number, input: ChatInput) {
  return safely(async () => openChat(await mustBeAllowed("money"), Number(id), input));
}
export async function emailReceipt(payment: number, key: string, to: string) {
  return safely(async () => { const user = await mustBeAllowed("money", 2); limit(`send:${user.id}`, 60, 60); return sendReceipt(user, Number(payment), String(key), to); });
}
export async function setBank(id: number | null, input: BankInput) {
  return safely(async () => saveBank(id === null ? null : Number(id), input, (await mustBeAllowed("admin")).name));
}
export async function setSender(id: number | null, input: SenderInput) {
  return safely(async () => { const user = await mustBeAllowed("admin"); limit(`sender:${user.id}`, 30, 15); await saveSender(id === null ? null : Number(id), input, user.name); });
}
export async function dropSender(id: number) {
  return safely(async () => removeSender(Number(id), (await mustBeAllowed("admin")).name));
}
export async function keepDraft(id: number | null, input: EmailInput) {
  return safely(async () => saveDraft(await mustBeAllowed("email"), id === null ? null : Number(id), input));
}
export async function dropDraft(id: number) {
  return safely(async () => deleteDraft(await mustBeAllowed("email"), Number(id)));
}
export async function sendDraft(id: number, input: EmailInput) {
  return safely(async () => { const user = await mustBeAllowed("email"); limit(`send:${user.id}`, 60, 60); return sendEmail(user, saveDraft(user, Number(id), input)); });
}
export async function writeAgain(id: number) {
  return safely(async () => { const user = await mustBeAllowed("email"); limit(`again:${user.id}`, 60, 60); return useAgain(user, Number(id)); });
}
export async function addDownload(id: number, download: number) {
  return safely(async () => attachDownload(await mustBeAllowed("email"), Number(id), Number(download)));
}
export async function dropEmailFile(id: number) {
  return safely(async () => detach(await mustBeAllowed("email"), Number(id)));
}
export async function keepTemplate(input: { name: string; subject: string; html: string }) {
  return safely(async () => saveTemplate(await mustBeAllowed("email"), input));
}
export async function dropTemplate(id: number) {
  return safely(async () => removeTemplate(await mustBeAllowed("email"), Number(id)));
}
export async function askCopyCode(address: string) {
  return safely(async () => { const user = await mustBeAllowed("email"); limit(`copy:${user.id}`, 6, 60); await askCopy(user, address); });
}
export async function confirmCopyCode(code: string) {
  return safely(async () => confirmCopy(await mustBeAllowed("email"), String(code)));
}
export async function setCopies(bcc: string, invoices: string) {
  return safely(async () => saveMail({ bcc, invoices }, (await mustBeAllowed("admin")).name));
}
export async function setMailbox(address: string, password: string) {
  return safely(async () => { const user = await mustBeAllowed("admin"); limit(`sender:${user.id}`, 30, 15); await savePasswordOfMailbox({ address, password }, user.name); });
}
export async function findRate(currency: string, day: string) {
  return safely(async () => { const user = await mustBeAllowed("money"); limit(`rate:${user.id}`, 100, 15); return bankRate(String(currency), String(day)); });
}
export async function dropPayment(id: number, reason: string) {
  return safely(async () => { removePayment(await mustBeAllowed("money", 3), Number(id), String(reason ?? "")); return true; });
}
export async function addReceipt(id: number) {
  return safely(async () => makeReceipt(await mustBeAllowed("money", 2), Number(id)));
}
export async function newQuote(input: QuoteInput & { sign?: boolean }) {
  return safely(async () => { const user = await mustBeAllowed("money"); if (input.sign === true) needSignature(user); const id = makeQuote(user, input); if (input.sign === true) signPaper(user, id); return id; });
}
export async function setQuoteAnswer(id: number, answer: string) {
  return safely(async () => answerQuote(await mustBeAllowed("money"), Number(id), String(answer)));
}
export async function stopQuote(id: number, reason: string) {
  return safely(async () => cancelQuote(await mustBeAllowed("money"), Number(id), reason));
}
export async function stopInvoice(id: number, reason: string) {
  return safely(async () => { cancelInvoice(await mustBeAllowed("money"), Number(id), reason); return true; });
}
export async function saveVendorRecord(id: number | null, input: VendorInput) {
  return safely(async () => saveVendor(await mustBeAllowed("money"), id === null ? null : Number(id), input));
}
export async function dropVendor(id: number) {
  return safely(async () => { removeVendor(await mustBeAllowed("money", 3), Number(id)); return true; });
}
export async function newBill(input: BillInput) {
  return safely(async () => makeBill(await mustBeAllowed("money"), input));
}
export async function payBillRecord(id: number, input: PaymentInput) {
  return safely(async () => { payBill(await mustBeAllowed("money", 2), Number(id), input); return true; });
}
export async function dropBill(id: number) {
  return safely(async () => { removeBill(await mustBeAllowed("money", 3), Number(id)); return true; });
}

// ----- Downloads -----

export async function storeDownload(id: number | null, input: DownloadInput, upload: string | null) {
  return safely(async () => saveDownload(await mustBeAllowed("downloads", 2), id === null ? null : Number(id), input, upload === null ? null : String(upload)));
}
export async function shareFile(id: number, on: boolean) {
  return safely(async () => shareDownload(await mustBeAllowed("downloads", 2), Number(id), on === true));
}
export async function removeDownload(id: number) {
  return safely(async () => deleteDownload(await mustBeAllowed("downloads", 3), Number(id)));
}

// ----- Attendance and leave -----

/** With the door code turned on, the buttons without proof are closed on the server too */
const plainButtons = () => { if (strict()) throw new Problem("Use your phone and the code at the door."); };
export async function pairDoor(link: string) {
  return safely(async () => { limit(`pair:${await visitor()}`, 20, 15); await pairScreen(String(link)); });
}
export async function makeDoorLink() {
  return safely(async () => newPairLink((await mustBeAllowed("team", 3)).name));
}
export async function changeDoor(input: { on: boolean; wifi: boolean; addHere?: string; remove?: string }) {
  return safely(async () => setDoor(input, (await mustBeAllowed("team", 3)).name));
}
export async function askPhone() {
  return safely(async () => { const user = await mustBeAllowed("team"); limit(`phone:${user.id}`, 20, 60); return startPhone(user); });
}
export async function sendPhone(ticket: string, response: RegistrationResponseJSON) {
  return safely(async () => finishPhone(await mustBeAllowed("team"), String(ticket), response, (await headers()).get("user-agent") ?? ""));
}
export async function answerPhone(id: number, digits: string) {
  return safely(async () => { const user = await mustBeAllowed("team"); limit(`digits:${user.id}:${Number(id)}`, 10, 60); approvePhone(user, Number(id), String(digits)); });
}
export async function dropPhone(id: number) {
  return safely(async () => removePhone(await mustBeAllowed("team"), Number(id)));
}
export async function beginHome(note: string) {
  return safely(async () => { const user = await mustBeAllowed("team"); limit(`home:${user.id}`, 40, 60); return startHome(user, note); });
}
export async function homeFinished(ticket: string) {
  return safely(async () => homeDone(await mustBeAllowed("team"), ticket));
}
export async function sendScan(ticket: string, response: AuthenticationResponseJSON, step: Step) {
  return safely(async () => finishScan(await mustBeAllowed("team"), String(ticket), response, step));
}
export async function answerClock(serial: string, yes: boolean) {
  return safely(async () => answerMachine(String(serial), yes === true, (await mustBeAllowed("team", 3)).name));
}
export async function setPins(pins: Record<number, string>) {
  return safely(async () => savePins(pins, (await mustBeAllowed("team", 3)).name));
}

export async function comeIn(place: "office" | "home") {
  return safely(async () => { plainButtons(); checkIn(await mustBeAllowed("team"), place); });
}
export async function goOut() {
  return safely(async () => { plainButtons(); checkOut(await mustBeAllowed("team")); });
}
export async function stillHere() {
  return safely(async () => { plainButtons(); undoCheckOut(await mustBeAllowed("team")); });
}
export async function fixDay(person: number, day: string, input: { came: string; went: string; place: string; reason: string }) {
  return safely(async () => correctDay(await mustBeAllowed("team"), Number(person), day, input));
}

/** Emails never hold the reason of a leave. A failed email does not stop the request: it is also shown in the office. */
async function tell(to: { name: string; email: string }, subject: string, message: string, page = "leave", label = "Open leave") {
  const link = `${address()}/office/${page}`;
  await sendFormMail(
    { fromName: "Griffity Studios", subject, text: `Hi ${to.name},\n\n${message}\n\n${link}`, html: `<p>Hi ${escapeHtml(to.name)},</p><p>${escapeHtml(message).replace(/\n/g, "<br>")}</p><p><a href="${link}">${label}</a></p>` },
    process.env.SENDER_MAIL,
    to.email
  ).catch((error) => console.error("Office email failed:", error));
}
const span = (first: string, last: string) => (first === last ? `on ${first}` : `from ${first} to ${last}`);

export async function countLeave(input: LeaveInput) {
  return safely(async () => previewLeave(await mustBeAllowed("team"), input));
}
export async function requestLeave(input: LeaveInput) {
  return safely(async () => {
    const user = await mustBeAllowed("team");
    limit(`leave:${user.id}`, 20, 60);
    const { first, last, tell: approvers } = askLeave(user, input);
    after(() => Promise.all(approvers.map((a) => tell(a, `${user.name} asks for leave`, `${user.name} asks for leave ${span(first, last)}. One of you can approve it.`))));
  });
}
export async function answerLeave(id: number, yes: boolean, answer: string) {
  return safely(async () => {
    const user = await mustBeAllowed("team");
    const done = decideLeave(user, Number(id), yes === true, answer);
    if (!done.self) after(() => tell(done, yes ? "Your leave is approved" : "Your leave is not approved", `${user.name} ${yes ? "approved" : "did not approve"} your leave ${span(done.first, done.last)}.${done.note ? `\n\n${done.note}` : ""}`));
  });
}
export async function undoLeave(id: number) {
  return safely(async () => takeBackLeave(await mustBeAllowed("team"), Number(id)));
}

export async function setStaff(id: number, input: StaffInput) {
  return safely(async () => saveStaff(await mustBeAllowed("team", 3), Number(id), input));
}
export async function setHours(input: Hours) {
  return safely(async () => saveHours(input, (await mustBeAllowed("team", 3)).name));
}
export async function setKind(id: number | null, input: { name: string; days: string; paid: boolean; home: boolean; active: boolean }) {
  return safely(async () => saveKind(id, input, (await mustBeAllowed("team", 3)).name));
}
export async function addHoliday(first: string, last: string, name: string) {
  return safely(async () => saveHoliday(first, last, name, (await mustBeAllowed("team", 3)).name));
}
export async function dropHoliday(day: string) {
  return safely(async () => removeHoliday(day, (await mustBeAllowed("team", 3)).name));
}

// ----- Payroll. payUser checks the role and the phone code. -----

export async function setSalary(id: number, input: SalaryInput) {
  return safely(async () => saveSalary(await payUser(2), Number(id), input));
}
export async function dropSalary(id: number, since: string) {
  return safely(async () => removeSalary(await payUser(2), Number(id), since));
}
export async function giveAdvance(id: number, input: { day: string; amount: string; monthly: string; note: string }) {
  return safely(async () => addAdvance(await payUser(2), Number(id), input));
}
export async function dropAdvance(id: number) {
  return safely(async () => removeAdvance(await payUser(2), Number(id)));
}
export async function setSlip(month: string, id: number, form: SlipForm) {
  return safely(async () => saveSlip(await payUser(2), month, Number(id), form));
}
export async function addFestivalBonus(month: string) {
  return safely(async () => festivalBonus(await payUser(2), month));
}
export async function approvePay(month: string, net: number) {
  return safely(async () => approveMonth(await payUser(3), month, net));
}
export async function reopenPay(month: string) {
  return safely(async () => reopenMonth(await payUser(3), month));
}
export async function markPaid(month: string, day: string) {
  return safely(async () => {
    const people = payMonth(await payUser(3), month, day);
    const name = new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
    after(() => Promise.all(people.map((p) => tell(p, `Your payslip for ${name}`, `Your salary for ${name} is paid. Your payslip is ready in the office.`, "pay", "Open my payslips"))));
  });
}
export async function setPayRules(input: PayRules) {
  return safely(async () => savePayRules(input, (await payUser(3)).name));
}

// ----- Assets. The module checks each person's level. -----

export async function saveAssetItem(id: number | null, input: AssetInput) {
  return safely(async () => saveAsset(await mustBeAllowed("records"), id === null ? null : Number(id), input));
}
export async function moveAssetItem(id: number, what: AssetMove, input: { person?: string; note?: string }) {
  return safely(async () => { moveAsset(await mustBeAllowed("records"), Number(id), what, input); return true; });
}
export async function dropAsset(id: number) {
  return safely(async () => { removeAsset(await mustBeAllowed("records", 3), Number(id)); return true; });
}

// ----- Announcements and procedures. The module checks each person's level. -----

export async function saveRecordItem(kind: string, id: number | null, input: { title: string; data: Record<string, unknown> }) {
  return safely(async () => saveRecord(await mustBeAllowed("records", 1), kind, id === null || id === undefined ? null : Number(id), input));
}
export async function dropRecordItem(kind: string, id: number) {
  return safely(async () => removeRecord(await mustBeAllowed("records", 3), kind, Number(id)));
}

// ----- Client portal logins -----

export async function savePortalAccount(clientId: number, email: string, password: string) {
  return safely(async () => savePortalLogin(await mustBeAllowed("work", 2), Number(clientId), String(email ?? ""), String(password ?? "")));
}
export async function setPortalAccountActive(clientId: number, active: boolean) {
  return safely(async () => setPortalActive(await mustBeAllowed("work", 2), Number(clientId), Boolean(active)));
}

// ----- Projects and tasks. The module checks that the person is in the project. -----

export async function saveProjectRecord(id: number | null, input: ProjectInput) {
  return safely(async () => saveProject(await mustBeAllowed(null), id === null ? null : Number(id), input));
}
export async function dropProject(id: number) {
  return safely(async () => { removeProject(await mustBeAllowed("work", 3), Number(id)); syncSoon(); });
}
export async function handProject(id: number, input: { lead?: number; add?: number; out?: number }) {
  return safely(async () => {
    const user = await mustBeAllowed(null);
    if (input.out !== undefined) return leaveProject(user, Number(id), Number(input.out));
    giveProject(user, Number(id), input);
  });
}
export async function saveTaskRecord(id: number | null, input: TaskInput) {
  return safely(async () => {
    const user = await mustBeAllowed(null);
    limit(`task:${user.id}`, 300, 60);
    const saved = saveTask(user, id === null ? null : Number(id), input);
    syncSoon();
    return saved;
  });
}
export async function moveTaskTo(id: number, state: string) {
  return safely(async () => { moveTask(await mustBeAllowed(null), Number(id), String(state)); syncSoon(); });
}
export async function dropTask(id: number) {
  return safely(async () => { removeTask(await mustBeAllowed(null), Number(id)); syncSoon(); });
}
export async function openTaskMore(id: number) {
  return safely(async () => taskMore(await mustBeAllowed(null), Number(id)));
}
export async function addStep(task: number, text: string) {
  return safely(async () => addCheck(await mustBeAllowed(null), Number(task), text));
}
export async function setStep(id: number, done: boolean | null) {
  return safely(async () => setCheck(await mustBeAllowed(null), Number(id), done === null ? null : done === true));
}
export async function saveMilestoneRecord(project: number, id: number | null, input: MilestoneInput) {
  return safely(async () => saveMilestone(await mustBeAllowed(null), Number(project), id === null ? null : Number(id), input));
}
export async function dropMilestone(project: number, id: number) {
  return safely(async () => removeMilestone(await mustBeAllowed(null), Number(project), Number(id)));
}
export async function askApproval(project: number, id: number) {
  return safely(async () => askClient(await mustBeAllowed(null), Number(project), Number(id)));
}
export async function sendComment(target: { project?: number; task?: number }, input: { text: string; shared: boolean }) {
  return safely(async () => {
    const user = await mustBeAllowed(null);
    limit(`comment:${user.id}`, 200, 60);
    addComment(user, { project: target.project && Number(target.project), task: target.task && Number(target.task) }, { text: input.text, shared: input.shared === true });
  });
}
export async function dropComment(id: number) {
  return safely(async () => removeComment(await mustBeAllowed(null), Number(id)));
}
export async function shareWithClient(file: number, on: boolean) {
  return safely(async () => shareProjectFile(await mustBeAllowed(null), Number(file), on === true));
}
export async function dropProjectFile(id: number) {
  return safely(async () => removeFile(await mustBeAllowed(null), Number(id)));
}
export async function readNotice(id: number | null) {
  return safely(async () => { markSeen((await mustBeAllowed(null)).id, id === null ? null : Number(id)); });
}

// ----- Calendar -----

export async function saveMeetingRecord(id: number | null, input: MeetingInput) {
  return safely(async () => {
    const user = await mustBeAllowed(null);
    limit(`meeting:${user.id}`, 100, 60);
    const saved = saveMeeting(user, id === null ? null : Number(id), input);
    syncSoon();
    return saved;
  });
}
export async function dropMeeting(id: number) {
  return safely(async () => { removeMeeting(await mustBeAllowed(null), Number(id)); syncSoon(); });
}
export async function answerInvitation(id: number, yes: boolean) {
  return safely(async () => { answerMeeting(await mustBeAllowed(null), Number(id), yes === true); syncSoon(); });
}
export async function saveDecided(id: number, text: string) {
  return safely(async () => writeDecided(await mustBeAllowed(null), Number(id), String(text ?? "")));
}
export async function disconnectGoogle() {
  return safely(async () => forget((await mustBeAllowed(null)).id));
}

// ----- QR codes for files from somewhere else. Only super admins. -----
export async function saveQrCode(id: number | null, input: CodeInput) {
  return safely(async () => saveCode(await mustBeAllowed("admin"), id === null ? null : Number(id), input));
}
export async function cancelQrCode(id: number, reason: string) {
  return safely(async () => cancelCode(await mustBeAllowed("admin"), Number(id), String(reason)));
}
export async function dropQrFile(id: number) {
  return safely(async () => { await mustBeAllowed("admin"); dropCodeFile(Number(id)); });
}

// ----- Messages and applications from the website -----

const inboxKind = (kind: unknown): InboxKind => { if (kind !== "message" && kind !== "application") throw new Problem("This was not found."); return kind; };
const inboxSection = (kind: InboxKind) => (kind === "message" ? "messages" : "applications");
export async function saveInbox(kind: InboxKind, id: number, input: { state: string; note: string }) {
  return safely(async () => changeInbox(await mustBeAllowed(inboxSection(inboxKind(kind)), 2), kind, Number(id), input));
}
export async function dropInbox(kind: InboxKind, id: number) {
  return safely(async () => deleteInbox(await mustBeAllowed(inboxSection(inboxKind(kind)), 3), kind, Number(id)));
}
export async function makeClientFrom(id: number) {
  return safely(async () => clientFrom(await mustBeAllowed("messages", 2), Number(id)));
}

// ----- Prompts and links: for everyone who can sign in -----

export async function saveShelfItem(id: number | null, input: ShelfInput) {
  return safely(async () => saveShelf(await mustBeAllowed(null), id === null ? null : Number(id), input));
}
export async function dropShelfItem(id: number) {
  return safely(async () => dropShelf(await mustBeAllowed(null), Number(id)));
}
