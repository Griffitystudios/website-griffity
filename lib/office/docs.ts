import "server-only";
import { randomBytes } from "node:crypto";
import { rmSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import sanitizeHtml from "sanitize-html";
import { levelOf, type User } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { all as people, log, privateDir } from "@/lib/cms/db";
import { asStyle, dateLine, type DateStyle } from "@/lib/nepali";
import { address } from "./address";
import { getMeeting } from "./calendar";
import { newCode } from "./code";
import { all, one, run } from "./db";
import { docPdf } from "./doc-pdf";
import { emptyBody, enough, kindNames, plainText, result, type Body, type Fact, type Decision, type Director, type DocInput, type Kind, type Signer } from "./doc-words";
import { attach, saveDraft as newEmail } from "./emails";
import { paperFrom, privateTypes, templateFor, templates, typeName } from "./letter-templates";
import { notify } from "./notices";
import { fileName } from "./pdf";
import { activePeople, getPeople, nameOf } from "./people";
import { getProject, saveTask } from "./projects";
import { makeReference, today } from "./references";
import { getDepartments, getSetting, isDay } from "./settings";
import { currentSignature, hasSignature, type SignatureRow } from "./sign";
import { whatsappNumber } from "./send";

// Letters, minutes and board papers. A draft can be changed. A finished one is locked, has a number and a code, and is corrected with a new version.

type Row = { id: number; kind: Kind; root_id: number; version: number; state: "draft" | "done"; reference_id: number | null; type: string; title: string; day: string; style: DateStyle; html: string; body: string; code: string | null; department_id: number | null; client_id: number | null; event_id: number | null; shared_at: number | null; answer: "" | "yes" | "no"; answer_note: string; answer_at: number | null; by: string; by_id: number; at: number; updated_at: number; done_at: number | null; number: string | null; cancelled: string | null };
const select = "SELECT d.*, r.number, r.cancelled FROM docs d LEFT JOIN reference_numbers r ON r.id = d.reference_id";
const bodyOf = (r: Row): Body => ({ ...emptyBody, ...JSON.parse(r.body) });
/** Everyone who should sign: the names under a letter or minutes, or the directors who came */
export const signersOf = (kind: Kind, b: Body): Signer[] => (kind === "board" ? b.directors.filter((d) => d.present && d.name).map((d) => ({ user: d.user, name: d.name, role: d.role })) : b.signers.filter((s) => !s.plain));
/** Someone's pay, or a warning */
const isPrivate = (r: Pick<Row, "kind" | "type">) => r.kind === "letter" && privateTypes.includes(r.type);
const isSigner = (r: Row, user: User) => signersOf(r.kind, bodyOf(r)).some((s) => s.user === user.id);

// ----- Who may do what -----

const inMeeting = (user: User, r: Row) => r.event_id !== null && Boolean(getMeeting(user, r.event_id)?.mayWrite);
function mayRead(user: User, r: Row) {
  // The person it is about sees it when it is finished, not before
  if (isPrivate(r)) return r.by_id === user.id || levelOf(user, "staffpapers") >= 1 || (r.state === "done" && isSigner(r, user));
  if (r.by_id === user.id || isSigner(r, user)) return true;
  if (r.kind === "board") return levelOf(user, "board") >= 1 || bodyOf(r).directors.some((d) => d.user === user.id);
  const level = levelOf(user, "letters");
  return level >= 2 || (level === 1 && r.department_id !== null && r.department_id === user.department) || (r.kind === "minutes" && inMeeting(user, r));
}
function mayWrite(user: User, r: Row) {
  if (isPrivate(r)) return levelOf(user, "staffpapers") >= 2;
  if (r.kind === "board") return levelOf(user, "board") >= 2;
  return (r.by_id === user.id && (r.kind === "minutes" || levelOf(user, "letters") >= 1)) || levelOf(user, "letters") >= 2 || (r.kind === "minutes" && inMeeting(user, r));
}
export const mayMake = (user: User, kind: Kind) => (kind === "board" ? levelOf(user, "board") >= 2 : levelOf(user, "letters") >= 1 || (kind === "letter" && levelOf(user, "staffpapers") >= 2));
/** The page is there for everyone who can find something on it */
export const mayOpen = (user: User, kind: Kind) => (kind === "board" ? levelOf(user, "board") >= 1 : levelOf(user, "letters") >= 1 || kind === "minutes" || levelOf(user, "staffpapers") >= 1);

const find = (user: User, id: number) => { const r = one<Row>(`${select} WHERE d.id = ?`, id); return r && mayRead(user, r) ? r : undefined; };
function open(user: User, id: number) {
  const r = find(user, id);
  if (!r) throw new Problem("This paper was not found.");
  if (!mayWrite(user, r)) throw new Problem("You can read this paper, but not change it.");
  return r;
}
function draft(user: User, id: number) {
  const r = open(user, id);
  if (r.state !== "draft") throw new Problem("This paper is finished. Make a new version to change it.");
  return r;
}
function done(user: User, id: number) {
  const r = open(user, id);
  if (r.state !== "done") throw new Problem("Finish it first.");
  if (r.cancelled !== null) throw new Problem("This paper is cancelled.");
  return r;
}

export type DocClient = { id: number; name: string; contact: string; email: string; phone: string; address: string };
const clientSelect = "SELECT c.id, c.name, c.contact, c.email, c.phone, c.address FROM clients c";
function clientsFor(user: User, keep: number | null): DocClient[] {
  const most = Math.max(levelOf(user, "work"), levelOf(user, "money"));
  const list = most >= 2 ? all<DocClient>(`${clientSelect} ORDER BY c.name COLLATE NOCASE`) : most === 1 && user.department !== null ? all<DocClient>(`${clientSelect} WHERE c.department_id = ? ORDER BY c.name COLLATE NOCASE`, user.department) : [];
  const own = keep !== null && !list.some((c) => c.id === keep) ? one<DocClient>(`${clientSelect} WHERE c.id = ?`, keep) : undefined;
  return own ? [own, ...list] : list;
}

// ----- What is kept -----

const picture = /^\/office\/doc-file\/(\d+)$/;
const colour = [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s,.%]+\)$/i];
/** Keeps what the editor can make, and pictures only when they belong to this paper */
function tidy(html: unknown, pictures: number[], most = 600_000) {
  const text = String(html ?? "");
  if (text.length > most) throw new Problem("The text is too long.");
  return sanitizeHtml(text, {
    allowedTags: ["p", "h1", "h2", "h3", "h4", "strong", "b", "em", "i", "u", "s", "span", "mark", "sub", "sup", "a", "ul", "ol", "li", "div", "blockquote", "hr", "br", "img", "table", "colgroup", "col", "tbody", "thead", "tr", "th", "td"],
    allowedAttributes: { "*": ["style"], a: ["href"], img: ["src", "alt", "data-size", "data-place"], ol: ["start", "type"], ul: ["data-type"], li: ["data-type", "data-checked"], div: ["data-type"], mark: ["data-color"], th: ["colspan", "rowspan", "colwidth"], td: ["colspan", "rowspan", "colwidth"] },
    allowedStyles: { "*": { color: colour, "background-color": colour, "font-size": [/^\d{1,2}(\.\d{1,2})?(px|pt)$/], "text-align": [/^(left|center|right|justify)$/], width: [/^\d{1,4}(\.\d+)?px$/] } },
    allowedSchemes: ["http", "https", "mailto", "tel"], allowProtocolRelative: false,
    nonTextTags: ["style", "script", "textarea", "option", "noscript", "label"],
    exclusiveFilter: (f) => f.tag === "img" && !pictures.includes(Number(picture.exec(f.attribs.src ?? "")?.[1])),
  }).trim();
}
const line = (value: unknown, label: string, max = 200) => {
  const clean = String(value ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
  if (clean.length > max) throw new Problem(`“${label}” is too long.`);
  return clean;
};
const lines = (value: unknown, label: string, max: number) => {
  const clean = String(value ?? "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").trim();
  if (clean.length > max) throw new Problem(`“${label}” is too long.`);
  return clean;
};
const list = <T,>(value: unknown, most: number, label: string): T[] => { const rows = Array.isArray(value) ? value : []; if (rows.length > most) throw new Problem(`“${label}” can have ${most} lines at most.`); return rows as T[]; };
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const clock = (value: unknown) => { const t = String(value ?? "").trim(); if (t && !TIME.test(t)) throw new Problem("Write the times like 14:30."); return t; };
const dayOf = (value: unknown) => { const d = String(value ?? "").trim(); if (d && !isDay(d)) throw new Problem("Check the dates."); return d; };
const votes = (value: unknown) => { const v = String(value ?? "").trim(); if (v && !/^\d{1,3}$/.test(v)) throw new Problem("Votes are whole numbers."); return v; };

/** Only the parts that belong to this kind of paper */
function clean(kind: Kind, input: Partial<Body>, pictures: number[]): Body {
  const known = getPeople();
  const person = (id: unknown) => known.find((p) => p.id === Number(id))?.id ?? null;
  const base: Body = { ...emptyBody, np: input.np === true };
  const signers = () => list<Signer>(input.signers, 12, "Signatures").map((s) => ({ user: person(s?.user), name: line(s?.name, "Name", 120), role: line(s?.role, "Role", 120), ...(s?.plain === true && { plain: true }) })).filter((s) => s.name || s.role);
  if (kind === "letter") return { ...base, to: lines(input.to, "To", 600), subject: line(input.subject, "Subject", 200), close: line(input.close, "Closing", 120), look: (["title", "wide"] as const).find((l) => l === input.look) ?? "", facts: list<Fact>(input.facts, 24, "Lines under the title").map((f) => ({ label: line(f?.label, "Line", 60), value: f?.day === true ? "" : lines(f?.value, "Line", 400), day: f?.day === true })).filter((f) => f.label || f.value || f.day), signers: signers() };
  const meeting = { ...base, start: clock(input.start), finish: clock(input.finish), place: line(input.place, "Place", 300) };
  if (kind === "minutes") return {
    ...meeting, lead: line(input.lead, "Led by", 160), writer: line(input.writer, "Written by", 160), came: line(input.came, "Who came", 1000), away: line(input.away, "Who could not come", 600), next: line(input.next, "Next meeting", 200), signers: signers(),
    topics: list<Body["topics"][number]>(input.topics, 40, "Topics").map((t) => ({ title: line(t?.title, "Topic", 300), talk: tidy(t?.talk, pictures, 100_000), decided: tidy(t?.decided, pictures, 100_000) })).filter((t) => t.title || plainText(t.talk) || plainText(t.decided)),
    todo: list<Body["todo"][number]>(input.todo, 60, "To do").map((t) => { const user = person(t?.user); return { what: line(t?.what, "To do", 200), user, who: user ? nameOf(user, known) : line(t?.who, "Who", 120), due: dayOf(t?.due), task: user !== null && t?.task === true, ...(Number(t?.made) && { made: Number(t.made) }) }; }).filter((t) => t.what),
  };
  return {
    ...meeting, no: line(input.no, "Meeting no", 40), chair: line(input.chair, "Chairperson", 160), notice: dayOf(input.notice),
    directors: list<Director>(input.directors, 30, "Directors").map((d) => ({ user: person(d?.user), name: line(d?.name, "Director", 120), role: line(d?.role, "Role", 80), present: d?.present === true })).filter((d) => d.name),
    last: list<Body["last"][number]>(input.last, 30, "Decided last time").map((l) => ({ decided: line(l?.decided, "Decided last time", 300), since: line(l?.since, "What happened since", 300) })).filter((l) => l.decided || l.since),
    decisions: list<Decision>(input.decisions, 40, "Decisions").map((d) => ({ title: line(d?.title, "Decision", 300), text: tidy(d?.text, pictures, 200_000), yes: votes(d?.yes), no: votes(d?.no), none: votes(d?.none), other: lines(d?.other, "Other opinion", 1000), tie: (["yes", "no"] as const).find((t) => t === d?.tie) ?? "" as const })).filter((d) => d.title || plainText(d.text)),
  };
}
const picturesOf = (root: number) => all<{ id: number }>("SELECT id FROM doc_files WHERE doc_id = ?", root).map((f) => f.id);
/** Only minutes have a name of their own. A letter is known by its subject, a board meeting by its number. */
const titleOf = (kind: Kind, title: string, b: Body, client: string) => (kind === "minutes" ? title : kind === "board" ? `Board meeting ${b.no}`.trim() : b.look && b.subject && b.to ? `${b.subject.replace(/!$/, "")} for ${b.to.split("\n")[0]}`.slice(0, 200) : b.subject || (b.to ? `Letter for ${b.to.split("\n")[0]}`.slice(0, 200) : client && `Letter for ${client}`));

// ----- Making one -----

function insert(user: User, kind: Kind, type: string, v: { title?: string; day?: string; style?: DateStyle; html?: string; body?: Partial<Body>; client?: number | null; event?: number | null; department?: number | null }) {
  const now = Date.now();
  const id = Number(run("INSERT INTO docs (kind, type, title, day, style, html, body, department_id, client_id, event_id, by, by_id, at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", kind, type, v.title ?? "", v.day ?? today(), v.style ?? lastStyle(user, kind), v.html ?? "", JSON.stringify({ ...emptyBody, ...v.body }), v.department ?? user.department ?? (getDepartments().find((d) => d.active)?.id ?? null), v.client ?? null, v.event ?? null, user.name, user.id, now, now).lastInsertRowid);
  run("UPDATE docs SET root_id = id WHERE id = ?", id);
  return id;
}
/** The last choice of this person for this kind of paper */
const lastStyle = (user: User, kind: Kind) => asStyle(one<{ style: string }>("SELECT style FROM docs WHERE kind = ? AND by_id = ? ORDER BY updated_at DESC LIMIT 1", kind, user.id)?.style, "both+day");
const me = (user: User, role: string): Signer => ({ user: user.id, name: user.name, role });

/** The papers this person may start, with what the form needs */
export function startsFor(user: User) {
  const names = getDepartments().filter((d) => d.active).map((d) => d.name), own = getDepartments().find((d) => d.id === user.department && d.active)?.name;
  return {
    blank: levelOf(user, "letters") >= 1, people: activePeople().map((p) => p.name), clients: clientsFor(user, null),
    templates: templates.filter((t) => levelOf(user, privateTypes.includes(t.type) ? "staffpapers" : "letters") >= (privateTypes.includes(t.type) ? 2 : 1)).map(({ key, group, title, about, fields }) => ({ key, group, title, about, fields: fields.map((f) => (f.kind === "department" ? { ...f, options: names, value: own ?? names[0] } : f)) })),
  };
}
export type Starts = ReturnType<typeof startsFor>;

export function newLetter(user: User, input: { template: string; day: string; values: Record<string, unknown> }) {
  if (!mayMake(user, "letter")) throw new Problem("Your role does not allow this.");
  const paper = getSetting("paper"), starts = startsFor(user);
  if (input.template === "blank") { if (!starts.blank) throw new Problem("Your role does not allow this."); return insert(user, "letter", "LET", { body: { close: "With kind regards,", signers: [me(user, `For ${paper.name}`)] } }); }
  const template = templateFor(String(input.template)), form = starts.templates.find((t) => t.key === template?.key);
  if (!template || !form) throw new Problem("Choose a letter.");
  const values: Record<string, string> = {};
  let client: number | null = null;
  for (const f of form.fields) {
    const given = input.values?.[f.key] ?? f.value;
    let v = f.kind === "long" ? lines(given, f.label, 4000) : line(given, f.label, 300);
    if (f.required && !v) throw new Problem(`Write “${f.label}”.`);
    if (!v) continue;
    if (f.kind === "date" && !isDay(v)) throw new Problem(`Choose a date for “${f.label}”.`);
    if ((f.kind === "choice" || f.kind === "department") && !f.options?.includes(v)) throw new Problem(`Choose “${f.label}” from the list.`);
    if (f.kind === "money") { v = v.replace(/^(rs|npr)\.?\s*/i, "").replace(/[,\s]/g, ""); if (!/^\d{1,10}(\.\d{1,2})?$/.test(v)) throw new Problem(`“${f.label}” is a number, like 45000.`); }
    if (f.kind === "number" && !/^\d{1,3}(\.\d)?$/.test(v)) throw new Problem(`“${f.label}” is a number.`);
    if (f.key === "probation" && Number(v) > 6) throw new Problem("By law a trial period can be six months at most.");
    if (f.kind === "client") { client = starts.clients.find((c) => c.id === Number(v))?.id ?? null; if (client === null) throw new Problem("Choose a client from the list."); continue; }
    values[f.key] = v;
  }
  const day = isDay(String(input.day)) ? String(input.day) : today();
  const made = paperFrom(template, values, { company: paper.name, address: paper.address.replace(/,\s*Nepal$/i, ""), me: user.name });
  // Someone who works here can sign with their own signature
  const same = activePeople().filter((p) => p.name.toLowerCase() === (values.name ?? "").toLowerCase()), worker = same.length === 1 ? same[0] : null;
  const signers = made.signers.map((s) => (s.who === "me" ? me(user, s.role) : { user: worker && s.who === values.name ? worker.id : null, name: s.who, role: s.role }));
  const body: Partial<Body> = { to: made.to, subject: made.subject, look: made.look, facts: made.facts, signers };
  return insert(user, "letter", template.type, { day, client, title: titleOf("letter", "", { ...emptyBody, ...body }, ""), html: tidy(made.html, []), body });
}

/** From a meeting in the calendar, with everything that is known already. Opens the ones that are there. */
export function newMinutes(user: User, event: number | null) {
  const m = event === null ? null : getMeeting(user, event);
  if (event !== null && !m) throw new Problem("This meeting was not found.");
  if (m ? !m.mayWrite : !mayMake(user, "minutes")) throw new Problem("Your role does not allow this.");
  const signers = [me(user, "Written by"), { user: null, name: "", role: "Read and approved by" }];
  if (!m) return insert(user, "minutes", "MIN", { body: { writer: user.name, signers } });
  const known = one<{ id: number }>("SELECT id FROM docs WHERE event_id = ? AND kind = 'minutes' ORDER BY id DESC LIMIT 1", m.id);
  if (known) return known.id;
  const client = m.projectId ? (one<{ client_id: number }>("SELECT client_id FROM projects WHERE id = ?", m.projectId)?.client_id ?? null) : null;
  const came = m.people.filter((p) => p.answer !== "no").map((p) => p.name), away = m.people.filter((p) => p.answer === "no").map((p) => p.name);
  const safe = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return insert(user, "minutes", "MIN", { title: m.title, day: m.day, client, event: m.id, department: m.departmentId ?? user.department, body: { start: m.start, finish: m.finish, place: m.place, lead: m.by, writer: user.name, came: came.join(", "), away: away.join(", "), signers, topics: m.decided.split("\n").map((t) => t.trim()).filter(Boolean).slice(0, 40).map((t) => ({ title: "", talk: "", decided: `<p>${safe(t)}</p>` })) } });
}

export function newBoard(user: User) {
  if (!mayMake(user, "board")) throw new Problem("Your role does not allow this.");
  const year = today().slice(0, 4);
  const count = one<{ n: number }>("SELECT COUNT(*) AS n FROM docs WHERE kind = 'board' AND version = 1 AND substr(day, 1, 4) = ?", year)!.n;
  const before = one<Row>(`${select} WHERE d.kind = 'board' AND d.state = 'done' AND r.cancelled IS NULL ORDER BY d.day DESC, d.id DESC LIMIT 1`);
  const old = before && bodyOf(before);
  // The first time: everyone with the role for owners
  const owners = people<{ id: number; name: string }>("SELECT u.id, u.name FROM users u JOIN roles r ON r.id = u.role_id WHERE u.active = 1 AND r.name = 'Owner' ORDER BY u.id");
  const directors = old?.directors.map((d) => ({ ...d, present: true })) ?? owners.map((p, i) => ({ user: p.id, name: p.name, role: i ? "Director" : "Chairperson", present: true }));
  return insert(user, "board", "BRD", { title: "Board meeting", body: { no: `${String(count + 1).padStart(2, "0")} / ${year}`, chair: old?.chair ?? directors[0]?.name ?? "", place: old?.place ?? "", directors, last: old?.decisions.map((d) => ({ decided: d.title, since: "" })) ?? [] } });
}

// ----- Reading -----

export type DocLine = { id: number; kind: Kind; number: string; version: number; title: string; day: string; draft: boolean; cancelled: string | null; client: string; shared: boolean; answer: "" | "yes" | "no"; signs: number; signers: number; mine: boolean; by: string };
const signed = (id: number) => all<{ user_id: number; name: string; day: string }>("SELECT user_id, name, day FROM doc_signs WHERE doc_id = ? ORDER BY at", id);
export function listDocs(user: User, kind: Kind): DocLine[] {
  // The newest version of each
  return all<Row>(`${select} WHERE d.kind = ? AND d.id = (SELECT MAX(x.id) FROM docs x WHERE x.root_id = d.root_id) ORDER BY d.day DESC, d.id DESC LIMIT 800`, kind).filter((r) => mayRead(user, r)).map((r) => {
    const s = signed(r.id), who = signersOf(r.kind, bodyOf(r));
    return { id: r.id, kind: r.kind, number: r.number ?? "", version: r.version, title: r.title || (kind === "letter" ? "Letter without a subject" : "Without a name"), day: r.day, draft: r.state === "draft", cancelled: r.cancelled, client: r.client_id ? (one<{ name: string }>("SELECT name FROM clients WHERE id = ?", r.client_id)?.name ?? "") : "", shared: r.shared_at !== null, answer: r.answer, signs: s.length, signers: who.length, mine: r.state === "done" && r.cancelled === null && who.some((w) => w.user === user.id) && !s.some((x) => x.user_id === user.id), by: r.by };
  });
}

export type DocSent = { way: "email" | "whatsapp" | "portal" | "hidden"; to: string; state: string; by: string; at: number; email?: number };
export type Doc = { id: number; kind: Kind; version: number; state: "draft" | "done"; number: string; title: string; day: string; style: DateStyle; html: string; body: Body; client: number | null; department: number | null; event: number | null; shared: boolean; answer: "" | "yes" | "no"; answerNote: string; answerAt: number | null; cancelled: string | null; by: string; seen: number; mayWrite: boolean; mayCancel: boolean; maySign: boolean; signs: { user: number; name: string; day: string; mine: boolean }[]; versions: { id: number; version: number; draft: boolean }[]; sent: DocSent[] };
export function getDoc(user: User, id: number): Doc | null {
  const r = find(user, id);
  if (!r) return null;
  const versions = all<{ id: number; version: number; state: string }>("SELECT id, version, state FROM docs WHERE root_id = ? ORDER BY version", r.root_id);
  const s = signed(r.id);
  const newest = versions.at(-1)!.id === r.id;
  const sent = [
    ...all<DocSent>("SELECT way, recipient AS 'to', 'sent' AS state, by, at FROM doc_sends WHERE doc_id IN (SELECT id FROM docs WHERE root_id = ?)", r.root_id),
    ...all<DocSent>("SELECT 'email' AS way, recipients AS 'to', state, by, at, id AS email FROM emails WHERE state <> 'draft' AND doc_id IN (SELECT id FROM docs WHERE root_id = ?)", r.root_id),
  ].sort((a, b) => b.at - a.at);
  return {
    id: r.id, kind: r.kind, version: r.version, state: r.state, number: r.number ?? "", title: r.title, day: r.day, style: asStyle(r.style, "both+day"), html: r.html, body: bodyOf(r), client: r.client_id, department: r.department_id, event: r.event_id, shared: r.shared_at !== null, answer: r.answer, answerNote: r.answer_note, answerAt: r.answer_at, cancelled: r.cancelled, by: r.by, seen: r.updated_at,
    mayWrite: mayWrite(user, r) && newest && r.cancelled === null, mayCancel: r.state === "done" && r.cancelled === null && newest && mayWrite(user, r), maySign: r.state === "done" && r.cancelled === null && newest && isSigner(r, user) && !s.some((x) => x.user_id === user.id),
    signs: s.map((x) => ({ user: x.user_id, name: x.name, day: x.day, mine: x.user_id === user.id })), versions: versions.map((v) => ({ id: v.id, version: v.version, draft: v.state === "draft" })), sent,
  };
}
/** What the writing screen needs besides the paper itself */
export const docTools = (user: User, doc: Doc) => ({
  people: activePeople(), clients: clientsFor(user, doc.client), departments: getDepartments().filter((d) => d.active || d.id === doc.department).map((d) => ({ id: d.id, name: d.name })), signature: hasSignature(user), email: levelOf(user, "email") >= 1, project: doc.event !== null && Boolean(getProject(user, getMeeting(user, doc.event)?.projectId ?? 0)),
  portal: doc.client !== null && Boolean(one("SELECT 1 FROM portal_accounts WHERE client_id = ? AND active = 1", doc.client)),
});
export type DocTools = ReturnType<typeof docTools>;

// ----- Writing -----

export function saveDoc(user: User, id: number, input: DocInput): number {
  const r = draft(user, id);
  if (Number(input.seen) !== r.updated_at) throw new Problem("Someone else changed this paper just now. Reload the page to see it.");
  if (!isDay(String(input.day))) throw new Problem("Choose the date.");
  const body = clean(r.kind, input.body ?? {}, picturesOf(r.root_id));
  const client = r.kind === "board" || !input.client ? null : clientsFor(user, r.client_id).find((c) => c.id === Number(input.client));
  if (client === undefined) throw new Problem("Choose a client from the list.");
  const department = getDepartments().find((d) => d.id === Number(input.department))?.id ?? r.department_id;
  const now = Math.max(Date.now(), r.updated_at + 1);
  run("UPDATE docs SET title = ?, day = ?, style = ?, html = ?, body = ?, client_id = ?, department_id = ?, updated_at = ? WHERE id = ?", titleOf(r.kind, line(input.title, "Title", 200), body, client?.name ?? ""), input.day, asStyle(input.style, "both+day"), tidy(input.html, picturesOf(r.root_id)), JSON.stringify(body), client?.id ?? null, r.version > 1 ? r.department_id : department, now, id);
  return now;
}

export function finishDoc(user: User, id: number, sign: boolean) {
  const r = draft(user, id), b = bodyOf(r);
  if (!r.title) throw new Problem(r.kind === "letter" ? "Write a subject or who the letter is for." : "Write what the meeting was.");
  if (r.kind === "letter" && !plainText(r.html) && !r.html.includes("<img")) throw new Problem("The letter is still empty.");
  if (r.kind === "minutes" && !b.topics.length && !plainText(r.html)) throw new Problem("Write at least one topic.");
  if (r.kind === "board") {
    if (!b.directors.some((d) => d.present)) throw new Problem("Tick the directors who were present.");
    if (!b.decisions.length) throw new Problem("Write at least one decision.");
    const here = enough(b.directors).here;
    b.decisions.forEach((d, i) => {
      if (!d.title) throw new Problem(`Decision ${i + 1} has no name.`);
      if ([d.yes, d.no, d.none].reduce((t, v) => t + (Number(v) || 0), 0) > here) throw new Problem(`Decision ${i + 1} has more votes than directors who were present.`);
      if (result(d) === "tie") throw new Problem(`Decision ${i + 1} has equal votes. Choose what the chairperson decided.`);
    });
  }
  if (sign && !isSigner(r, user)) throw new Problem("Your name is not under this paper.");
  if (sign && !hasSignature(user)) throw new Problem("Add your signature under My account first.");
  if (r.department_id === null) throw new Problem("Choose a department.");
  const now = Date.now();
  let reference = r.reference_id;
  if (reference === null) {
    const client = r.client_id ? one<{ name: string }>("SELECT name FROM clients WHERE id = ?", r.client_id)?.name : "";
    reference = makeReference(user, { department: r.department_id!, type: r.type, date: r.day, title: isPrivate(r) ? typeName(r.type).replace(/^./, (c) => c.toUpperCase()) : r.title.length < 3 ? `${kindNames[r.kind].one}: ${r.title}` : r.title, recipient: isPrivate(r) ? "" : (r.kind === "letter" ? b.to.split("\n")[0].slice(0, 160) : "") || client || "", note: "", style: r.style }, true).id;
  }
  run("UPDATE docs SET state = 'done', reference_id = ?, code = ?, done_at = ?, updated_at = ? WHERE id = ? AND state = 'draft'", reference, newCode(), now, now, id);
  if (r.version === 1 && r.kind === "minutes") {
    const project = r.event_id ? (getMeeting(user, r.event_id)?.projectId ?? null) : null;
    const todo = b.todo.map((t) => {
      if (!t.task || !t.user || t.made) return t;
      const make = (p: number | null) => saveTask(user, null, { project: p, milestone: null, title: t.what, about: `From the minutes “${r.title}”`, state: "todo", priority: 2, due: t.due, assignee: t.user, shared: false });
      try { return { ...t, made: make(project && getProject(user, project) ? project : null) }; } catch (error) { if (!(error instanceof Problem)) throw error; try { return { ...t, made: make(null) }; } catch { return t; } }
    });
    run("UPDATE docs SET body = ? WHERE id = ?", JSON.stringify({ ...b, todo }), id);
    if (r.event_id) run("UPDATE events SET decided = ? WHERE id = ? AND decided = ''", b.topics.map((t) => plainText(t.decided)).filter(Boolean).join("\n").slice(0, 6000), r.event_id);
  }
  if (sign) signDoc(user, id);
  const waiting = signersOf(r.kind, b).map((s) => s.user).filter((u) => u !== user.id);
  notify(waiting, user.id, `${user.name} asks you to sign “${r.title}”`, `/office/doc/${id}`, true);
  log(user.name, `Finished the ${kindNames[r.kind].one} ${one<{ number: string }>("SELECT number FROM reference_numbers WHERE id = ?", reference!)!.number}${r.version > 1 ? `, version ${r.version}` : ""}`);
}

/** A copy that can be changed. The old one stays as it is, and its code says that there is a newer one once this is finished. */
export function newVersion(user: User, id: number) {
  const r = done(user, id);
  const last = one<{ id: number; version: number; state: string }>("SELECT id, version, state FROM docs WHERE root_id = ? ORDER BY version DESC LIMIT 1", r.root_id)!;
  if (last.id !== r.id) { if (last.state === "draft") return last.id; throw new Problem("There is a newer version. Open that one."); }
  const now = Date.now();
  return Number(run("INSERT INTO docs (kind, root_id, version, reference_id, type, title, day, style, html, body, department_id, client_id, event_id, by, by_id, at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", r.kind, r.root_id, r.version + 1, r.reference_id, r.type, r.title, r.day, r.style, r.html, r.body, r.department_id, r.client_id, r.event_id, user.name, user.id, now, now).lastInsertRowid);
}
export function deleteDoc(user: User, id: number) {
  const r = draft(user, id);
  const files = r.version === 1 ? all<{ file_id: string }>("SELECT file_id FROM doc_files WHERE doc_id = ?", id) : [];
  run("DELETE FROM docs WHERE id = ?", id);
  for (const f of files) { rmSync(path.join(privateDir, f.file_id), { force: true }); run("DELETE FROM files WHERE id = ?", f.file_id); }
}
export function cancelDoc(user: User, id: number, reason: string) {
  const r = done(user, id);
  const why = line(reason, "Reason", 200);
  if (!why) throw new Problem("Write why it is cancelled.");
  run("UPDATE reference_numbers SET cancelled = ? WHERE id = ?", why, r.reference_id);
  log(user.name, `Cancelled the ${kindNames[r.kind].one} ${r.number}: ${why}`);
}

// ----- Signing. Only with one's own signature, and only where one's own name stands. -----

export function signDoc(user: User, id: number) {
  const r = find(user, id);
  if (!r) throw new Problem("This paper was not found.");
  if (r.state !== "done" || r.cancelled !== null) throw new Problem("This paper cannot be signed.");
  if (!isSigner(r, user)) throw new Problem("Your name is not under this paper.");
  if (one("SELECT 1 FROM docs WHERE root_id = ? AND version > ? AND state = 'done'", r.root_id, r.version)) throw new Problem("There is a newer version. Sign that one.");
  const own = currentSignature(user);
  if (!own) throw new Problem("Add your signature under My account first.");
  if (!run("INSERT OR IGNORE INTO doc_signs (doc_id, user_id, signature_id, name, day, at) VALUES (?, ?, ?, ?, ?, ?)", id, user.id, own.id, user.name, today(), Date.now()).changes) return;
  log(user.name, `Signed the ${kindNames[r.kind].one} ${r.number}`);
  if (r.by_id !== user.id) notify([r.by_id], user.id, `${user.name} signed “${r.title}”`, `/office/doc/${id}`);
}
export function unsignDoc(user: User, id: number) {
  const r = find(user, id);
  if (!r || !run("DELETE FROM doc_signs WHERE doc_id = ? AND user_id = ?", id, user.id).changes) throw new Problem("You have not signed this paper.");
  run("DELETE FROM signatures WHERE current = 0 AND user_id = ? AND id NOT IN (SELECT signature_id FROM signed) AND id NOT IN (SELECT signature_id FROM doc_signs)", user.id);
  log(user.name, `Took their signature off the ${kindNames[r.kind].one} ${r.number}`);
}

// ----- The PDF -----

type SignPicture = SignatureRow & { user_id: number; name: string; day: string };
const nameFor = (r: Row) => fileName(`${r.kind === "letter" ? typeName(r.type).replace(/^./, (c) => c.toUpperCase()) : r.kind === "minutes" ? "Minutes" : "Board meeting"} ${r.number ?? r.title}${r.version > 1 ? ` version ${r.version}` : ""}`);
async function pdfOf(r: Row) {
  const signs = all<SignPicture>("SELECT s.id, s.picture, s.width, s.height, d.user_id, d.name, d.day FROM doc_signs d JOIN signatures s ON s.id = d.signature_id WHERE d.doc_id = ?", r.id);
  const files = new Map(all<{ id: number; file_id: string }>("SELECT id, file_id FROM doc_files WHERE doc_id = ?", r.root_id).map((f) => [f.id, path.join(privateDir, f.file_id)]));
  return { name: nameFor(r), data: await docPdf({ kind: r.kind, title: r.title, day: r.day, style: asStyle(r.style, "both+day"), html: r.html, body: bodyOf(r), number: r.number ?? "", version: r.version, link: r.state === "done" && r.code ? `${address()}/check/${r.code}` : "", cancelled: r.cancelled, signs: signs.map((s) => ({ user: s.user_id, day: s.day, picture: Buffer.from(s.picture), width: s.width, height: s.height })), file: (src) => files.get(Number(picture.exec(src)?.[1])) ?? null }) };
}
export const docFile = async (user: User, id: number) => { const r = find(user, id); return r ? pdfOf(r) : null; };
/** The old address of a letter's PDF used its reference number */
export const docOfReference = (id: number) => one<{ id: number }>("SELECT id FROM docs WHERE reference_id = ? ORDER BY version DESC LIMIT 1", id)?.id ?? null;
/** A page with nothing on it but the letterhead, for the settings */
export const letterheadSample = () => docPdf({ kind: "letter", title: "", day: "", style: "en", html: "", body: emptyBody, number: "", version: 1, link: "", cancelled: null, signs: [], file: () => null, blank: true });

// ----- Pictures in the text -----

export const PICTURE_MB = 10;
export function mayAddPicture(user: User, id: number) {
  const r = draft(user, id);
  if (picturesOf(r.root_id).length >= 60) throw new Problem("A paper can have 60 pictures at most.");
  return r.root_id;
}
export function addPicture(root: number, file: { id: string; name: string; size: number }) {
  return Number(run("INSERT INTO doc_files (doc_id, file_id, name, size) VALUES (?, ?, ?, ?)", root, file.id, file.name, file.size).lastInsertRowid);
}
export function docPicture(user: User, id: number) {
  const f = one<{ doc_id: number; file_id: string; name: string }>("SELECT doc_id, file_id, name FROM doc_files WHERE id = ?", id);
  return f && all<Row>(`${select} WHERE d.root_id = ?`, f.doc_id).some((r) => mayRead(user, r)) ? { id: f.file_id, name: f.name } : null;
}

// ----- Sending -----

const what = (r: Row) => (r.kind === "letter" ? r.type !== "LET" ? `the ${typeName(r.type)}` : `our letter${bodyOf(r).subject ? `, “${bodyOf(r).subject}”` : ""}` : r.kind === "minutes" ? `the minutes of “${r.title}” on ${dateLine(r.day, "en")}` : `the decisions of our board meeting on ${dateLine(r.day, "en")}`);
const hello = (client?: DocClient) => `Hi ${client?.contact.replace(/^(mr|mrs|ms|miss|dr|er)\.?\s+/i, "").split(" ")[0] || client?.name || "there"},`;
const clientOf = (r: Row) => (r.client_id ? one<DocClient>(`${clientSelect} WHERE c.id = ?`, r.client_id) : undefined);
export const chatWords = (r: Pick<Doc, "id">) => { const row = one<Row>(`${select} WHERE d.id = ?`, r.id)!, c = clientOf(row); return { phone: c?.phone ?? "", body: `${hello(c)}\n\nHere is ${what(row)}.${row.kind === "minutes" ? " Please tell us if something is missing or not right." : ""}\n\nThank you.\nGriffity Studios` }; };

/** Opens in the Email section with the PDF attached. The person checks it and presses send there. */
export async function emailDoc(user: User, id: number): Promise<number> {
  const r = done(user, id), c = clientOf(r);
  if (levelOf(user, "email") < 1) throw new Problem("Your role does not have Email yet. An admin can turn it on under Roles.");
  const safe = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const text = [hello(c), `Please find attached ${what(r)}.`, ...(r.kind === "minutes" ? ["Please tell us if something is missing or not right."] : []), "Thank you."];
  const made = await pdfOf(r);
  const email = newEmail(user, null, { sender: null, to: c?.email ?? "", cc: "", subject: `${r.kind === "letter" ? (r.type !== "LET" ? typeName(r.type).replace(/^./, (c) => c.toUpperCase()) : bodyOf(r).subject || "Letter") : r.kind === "minutes" ? `Minutes: ${r.title}` : `Board meeting ${bodyOf(r).no}`} | Griffity Studios`.slice(0, 200), html: text.map((t) => `<p>${safe(t)}</p>`).join("") });
  const file = randomBytes(18).toString("base64url");
  await writeFile(path.join(privateDir, file), made.data, { flag: "wx" });
  run("INSERT INTO files (id, name, size, by, by_id, at) VALUES (?, ?, ?, ?, ?, ?)", file, made.name, made.data.length, user.name, user.id, Date.now());
  attach(user, email, { id: file, name: made.name, size: made.data.length }, false);
  run("UPDATE emails SET doc_id = ? WHERE id = ?", id, email);
  return email;
}

const DAYS = 90;
export function chatDoc(user: User, id: number, input: { phone: string; body: string }): string {
  const r = done(user, id);
  const phone = whatsappNumber(String(input.phone ?? ""));
  if (!phone) throw new Problem("Check the WhatsApp number. Start with the country code, like +977.");
  const body = lines(input.body, "Message", 4000);
  if (body.length < 5) throw new Problem("Write a message.");
  run("DELETE FROM doc_links WHERE until < ?", Date.now());
  const until = Date.now() + DAYS * 86_400_000;
  let token = one<{ token: string }>("SELECT token FROM doc_links WHERE doc_id = ?", id)?.token;
  if (token) run("UPDATE doc_links SET until = ? WHERE token = ?", until, token);
  else run("INSERT INTO doc_links (token, doc_id, until) VALUES (?, ?, ?)", (token = randomBytes(24).toString("base64url")), id, until);
  run("INSERT INTO doc_sends (doc_id, way, recipient, by, by_id, at) VALUES (?, 'whatsapp', ?, ?, ?, ?)", id, `+${phone}`, user.name, user.id, Date.now());
  log(user.name, `Opened WhatsApp with ${r.number} for +${phone}`);
  return `https://wa.me/${phone}?text=${encodeURIComponent(`${body}\n\n${address()}/share/paper/${token}`)}`;
}
export async function linkedDoc(token: string) {
  const r = /^[\w-]{32}$/.test(token) ? one<Row>(`${select} JOIN doc_links l ON l.doc_id = d.id WHERE l.token = ? AND l.until > ? AND r.cancelled IS NULL`, token, Date.now()) : undefined;
  return r ? pdfOf(r) : null;
}

/** Board papers never leave through the portal */
export function shareDoc(user: User, id: number, on: boolean) {
  const r = done(user, id);
  if (r.kind === "board") throw new Problem("Board papers are never shown to clients.");
  if (!r.client_id) throw new Problem("Choose the client first, with a new version.");
  const now = Date.now();
  run("UPDATE docs SET shared_at = NULL WHERE root_id = ? AND id <> ?", r.root_id, id);
  run("UPDATE docs SET shared_at = ?, answer = '', answer_note = '', answer_at = NULL WHERE id = ?", on ? now : null, id);
  run("INSERT INTO doc_sends (doc_id, way, recipient, by, by_id, at) VALUES (?, ?, ?, ?, ?, ?)", id, on ? "portal" : "hidden", clientOf(r)?.name ?? "", user.name, user.id, now);
  log(user.name, `${on ? "Shared" : "Stopped sharing"} ${r.number} with ${clientOf(r)?.name} in the portal`);
}

// ----- For the client -----

export type PortalDoc = { id: number; kind: "letter" | "minutes"; title: string; number: string; version: number; day: string; answer: "" | "yes" | "no"; note: string };
const portalWhere = "d.client_id = ? AND d.shared_at IS NOT NULL AND d.state = 'done' AND d.kind <> 'board' AND r.cancelled IS NULL";
export const portalDocs = (client: number): PortalDoc[] => all<Row>(`${select} WHERE ${portalWhere} ORDER BY d.day DESC, d.id DESC`, client).map((r) => ({ id: r.id, kind: r.kind as "letter", title: r.title, number: r.number!, version: r.version, day: r.day, answer: r.answer, note: r.answer_note }));
const portalRow = (client: number, id: number) => one<Row>(`${select} WHERE ${portalWhere} AND d.id = ?`, client, id);
export const portalDocFile = async (client: number, id: number) => { const r = portalRow(client, id); return r ? pdfOf(r) : null; };
export function answerDoc(me: { clientId: number; clientName: string }, id: number, yes: boolean, note: string) {
  const r = portalRow(me.clientId, id);
  if (!r || r.kind !== "minutes") throw new Problem("These minutes were not found.");
  const why = lines(note, "What is not right?", 1000);
  if (!yes && why.length < 3) throw new Problem("Write what is not right.");
  run("UPDATE docs SET answer = ?, answer_note = ?, answer_at = ? WHERE id = ?", yes ? "yes" : "no", yes ? "" : why, Date.now(), id);
  notify([r.by_id], null, yes ? `${me.clientName} confirmed the minutes “${r.title}”` : `${me.clientName} says something is not right in “${r.title}”: ${why.slice(0, 200)}`, `/office/doc/${id}`, true);
}

/** For the page behind the code. Never what was written or decided. */
export function checkDoc(code: string) {
  const r = one<Row>(`${select} WHERE d.code = ? AND d.state = 'done'`, code);
  if (!r) return null;
  return { what: r.kind === "letter" ? typeName(r.type) : kindNames[r.kind].one, number: r.number!, date: r.day, version: r.version, cancelled: r.cancelled !== null, newer: Boolean(one("SELECT 1 FROM docs WHERE root_id = ? AND version > ? AND state = 'done'", r.root_id, r.version)), signed: signed(r.id).map((s) => ({ name: s.name, day: s.day })) };
}
