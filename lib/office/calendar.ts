import "server-only";
import { levelOf, type User } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { log } from "@/lib/cms/db";
import { all, one, run, together } from "./db";
import { notify } from "./notices";
import { getPeople, nameOf } from "./people";
import { getProject } from "./projects";
import { getDepartments, isDay } from "./settings";
import { getHolidays, now, powers } from "./team";

// One calendar from everything that has a day: meetings, my tasks, milestones, people who are away and holidays.

export type Entry = { key: string; kind: "meeting" | "task" | "step" | "away" | "holiday" | "google"; day: string; start: string; finish: string; title: string; more: string; href: string; late?: boolean };
export type Meeting = { id: number; title: string; day: string; start: string; finish: string; place: string; about: string; decided: string; projectId: number | null; project: string; departmentId: number | null; department: string; by: string; byId: number; people: { id: number; name: string; answer: string }[]; mayChange: boolean; mayWrite: boolean; mine: boolean };

export const shift = (day: string, days: number) => new Date(Date.parse(`${day}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

type Raw = { id: number; title: string; day: string; start: string; finish: string; place: string; about: string; decided: string; projectId: number | null; project: string | null; departmentId: number | null; by: string; byId: number };
const select = "SELECT e.id, e.title, e.day, e.start, e.finish, e.place, e.about, e.decided, e.project_id AS projectId, p.name AS project, e.department_id AS departmentId, e.by, e.by_id AS byId FROM events e LEFT JOIN projects p ON p.id = e.project_id";
// Without a list of people a meeting is for a department, or for everyone
const forMe = "(e.by_id = ?1 OR EXISTS (SELECT 1 FROM event_people x WHERE x.event_id = e.id AND x.user_id = ?1) OR (NOT EXISTS (SELECT 1 FROM event_people x WHERE x.event_id = e.id) AND (e.department_id IS NULL OR e.department_id = ?2)))";
const seesAll = (user: User) => user.admin || levelOf(user, "overview") >= 1;

function shape(user: User, rows: Raw[]): Meeting[] {
  const people = getPeople();
  const departments = getDepartments();
  return rows.map((e) => {
    const invited = all<{ user_id: number; answer: string }>("SELECT user_id, answer FROM event_people WHERE event_id = ?", e.id).map((x) => ({ id: x.user_id, name: nameOf(x.user_id, people), answer: x.answer })).filter((x) => x.name);
    const mine = e.byId === user.id || (invited.length ? invited.some((x) => x.id === user.id) : e.departmentId === null || e.departmentId === user.department);
    return { ...e, project: e.project ?? "", department: departments.find((d) => d.id === e.departmentId)?.name ?? "", people: invited, mayChange: user.admin || e.byId === user.id, mayWrite: user.admin || mine, mine };
  });
}
export const listMeetings = (user: User, first: string, last: string, everyone = false) =>
  shape(user, all<Raw>(`${select} WHERE ${everyone && seesAll(user) ? "(1 = 1 OR ?1 = ?2)" : forMe} AND e.day BETWEEN ?3 AND ?4 ORDER BY e.day, e.start = '', e.start, e.id`, user.id, user.department ?? -1, first, last));
export function getMeeting(user: User, id: number) {
  return shape(user, all<Raw>(`${select} WHERE ${seesAll(user) ? "(1 = 1 OR ?1 = ?2)" : forMe} AND e.id = ?3`, user.id, user.department ?? -1, id))[0] ?? null;
}

export type MeetingInput = { title: string; day: string; start: string; finish: string; place: string; about: string; decided: string; project: number | null; department: number | null; people: number[]; weeks: number };
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const text = (value: unknown, label: string, max: number) => {
  const clean = String(value ?? "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim();
  if (clean.length > max) throw new Problem(`“${label}” is too long.`);
  return clean;
};
const short = (value: unknown, label: string, max: number) => text(value, label, max).replace(/\s+/g, " ");
const when = (m: { day: string; start: string }) => `${new Date(`${m.day}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })}${m.start && ` at ${m.start}`}`;

export function saveMeeting(user: User, id: number | null, input: MeetingInput): number {
  const old = id === null ? null : getMeeting(user, id);
  if (id !== null && !old) throw new Problem("This meeting was not found.");
  if (old && !old.mayChange) throw new Problem(`Only ${old.by} can change this meeting.`);
  const title = short(input.title, "What is it about?", 160);
  if (!title) throw new Problem("Give the meeting a name.");
  if (!isDay(String(input.day))) throw new Problem("Choose the day.");
  const start = String(input.start ?? ""), finish = String(input.finish ?? "");
  if ((start && !TIME.test(start)) || (finish && !TIME.test(finish))) throw new Problem("Write the times like 14:30.");
  if (finish && (!start || finish <= start)) throw new Problem("The meeting has to end after it starts.");
  const project = input.project ? Number(input.project) : null;
  if (project && project !== old?.projectId && !getProject(user, project)) throw new Problem("Choose a project from the list.");
  const department = input.department ? Number(input.department) : null;
  if (department && !getDepartments().some((d) => d.id === department)) throw new Problem("Choose a department from the list.");
  const known = getPeople();
  const chosen = [...new Set((Array.isArray(input.people) ? input.people : []).map(Number))];
  if (chosen.some((p) => !known.some((x) => x.id === p && (x.active || old?.people.some((o) => o.id === p))))) throw new Problem("Choose people from the list.");
  const people = chosen.length && !chosen.includes(user.id) && !old ? [user.id, ...chosen] : chosen;
  const weeks = old ? 1 : Math.min(26, Math.max(1, Math.round(Number(input.weeks)) || 1));
  const values = [title, start, finish, short(input.place, "Place or link", 300), text(input.about, "Details", 3000), text(input.decided, "What was decided", 6000), project, department] as const;
  let first = id ?? 0;
  together(() => {
    if (old) {
      run("UPDATE events SET title = ?, start = ?, finish = ?, place = ?, about = ?, decided = ?, project_id = ?, department_id = ?, day = ? WHERE id = ?", ...values, input.day, old.id);
      for (const p of old.people) if (!people.includes(p.id)) run("DELETE FROM event_people WHERE event_id = ? AND user_id = ?", old.id, p.id);
      // Another time is another question
      if (old.day !== input.day || old.start !== start) run("UPDATE event_people SET answer = '' WHERE event_id = ? AND user_id <> ?", old.id, user.id);
      for (const p of people) run("INSERT OR IGNORE INTO event_people (event_id, user_id) VALUES (?, ?)", old.id, p);
    } else for (let i = 0; i < weeks; i++) {
      const made = Number(run("INSERT INTO events (title, start, finish, place, about, decided, project_id, department_id, day, by, by_id, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", ...values, shift(input.day, i * 7), user.name, user.id, Date.now()).lastInsertRowid);
      if (!i) first = made;
      for (const p of people) run("INSERT INTO event_people (event_id, user_id, answer) VALUES (?, ?, ?)", made, p, p === user.id ? "yes" : "");
    }
  });
  const told = people.length ? people : known.filter((p) => department === null || p.department === department).map((p) => p.id);
  const href = `/office/calendar?m=${input.day.slice(0, 7)}&meeting=${first}`;
  const line = when({ day: input.day, start });
  if (input.day >= now().day) {
    if (!old) notify(told, user.id, `${user.name} invites you to “${title}” on ${line}${weeks > 1 ? `, and every week after (${weeks} times)` : ""}`, href, true);
    else {
      const before = old.people.length ? old.people.map((p) => p.id) : [];
      notify(told.filter((p) => people.length && !before.includes(p)), user.id, `${user.name} invites you to “${title}” on ${line}`, href, true);
      if (old.day !== input.day || old.start !== start || old.place !== values[3]) notify(told.filter((p) => !people.length || before.includes(p)), user.id, `“${title}” changed: now ${line}${values[3] && `, ${values[3]}`}`, href, true);
    }
  }
  return first;
}
export function removeMeeting(user: User, id: number) {
  const m = getMeeting(user, id);
  if (!m) throw new Problem("This meeting was not found.");
  if (!m.mayChange) throw new Problem(`Only ${m.by} can remove this meeting.`);
  run("DELETE FROM events WHERE id = ?", id);
  log(user.name, `Removed the meeting “${m.title}” of ${m.day}`);
  if (m.day >= now().day) notify(m.people.length ? m.people.map((p) => p.id) : getPeople().filter((p) => m.departmentId === null || p.department === m.departmentId).map((p) => p.id), user.id, `“${m.title}” on ${when(m)} is cancelled`, "/office/calendar", true);
}
export function answerMeeting(user: User, id: number, yes: boolean) {
  const m = getMeeting(user, id);
  if (!m || !run("UPDATE event_people SET answer = ? WHERE event_id = ? AND user_id = ?", yes ? "yes" : "no", id, user.id).changes) throw new Problem("You are not invited to this meeting.");
  if (!yes) notify([m.byId], user.id, `${user.name} cannot come to “${m.title}” on ${when(m)}`, `/office/calendar?m=${m.day.slice(0, 7)}&meeting=${id}`);
}
/** Anyone who was there can write down what was decided */
export function writeDecided(user: User, id: number, value: string) {
  const m = getMeeting(user, id);
  if (!m?.mayWrite) throw new Problem("You cannot write in this meeting.");
  run("UPDATE events SET decided = ? WHERE id = ?", text(value, "What was decided", 6000), id);
}

/** Everything with a day in it, for one person */
export function entries(user: User, first: string, last: string, everyone = false): Entry[] {
  const today = now().day;
  const list: Entry[] = getHolidays().filter((h) => h.day >= first && h.day <= last).map((h) => ({ key: `h${h.day}`, kind: "holiday", day: h.day, start: "", finish: "", title: h.name, more: "Holiday", href: "" }));
  for (const m of listMeetings(user, first, last, everyone)) list.push({ key: `m${m.id}`, kind: "meeting", day: m.day, start: m.start, finish: m.finish, title: m.title, more: [m.place, m.project].filter(Boolean).join(" · "), href: `meeting:${m.id}` });
  for (const t of all<{ id: number; title: string; due: string; projectId: number | null; project: string | null }>("SELECT t.id, t.title, t.due, t.project_id AS projectId, p.name AS project FROM tasks t LEFT JOIN projects p ON p.id = t.project_id WHERE t.assignee_id = ? AND t.state <> 'done' AND t.due BETWEEN ? AND ? ORDER BY t.priority DESC, t.id", user.id, first, last))
    list.push({ key: `t${t.id}`, kind: "task", day: t.due, start: "", finish: "", title: t.title, more: t.project ?? "Office task", href: t.projectId ? `/office/projects/${t.projectId}?task=${t.id}` : `/office/tasks?task=${t.id}`, late: t.due < today });
  // Big dates of the projects I work on. People who look after everything can see them all
  const mine = "(p.lead_id = ?1 OR EXISTS (SELECT 1 FROM project_members m WHERE m.project_id = p.id AND m.user_id = ?1))";
  const which = everyone && seesAll(user) ? "(1 = 1 OR ?1 = 0)" : mine;
  for (const m of all<{ id: number; title: string; due: string; projectId: number; project: string }>(`SELECT m.id, m.title, m.due, p.id AS projectId, p.name AS project FROM milestones m JOIN projects p ON p.id = m.project_id WHERE ${which} AND m.done = 0 AND p.status <> 'Done' AND m.due BETWEEN ?2 AND ?3`, user.id, first, last))
    list.push({ key: `s${m.id}`, kind: "step", day: m.due, start: "", finish: "", title: m.title, more: m.project, href: `/office/projects/${m.projectId}?tab=plan`, late: m.due < today });
  for (const p of all<{ id: number; name: string; due: string }>(`SELECT p.id, p.name, p.due FROM projects p WHERE ${which} AND p.status <> 'Done' AND p.due BETWEEN ?2 AND ?3`, user.id, first, last))
    list.push({ key: `p${p.id}`, kind: "step", day: p.due, start: "", finish: "", title: `${p.name} is due`, more: "Project", href: `/office/projects/${p.id}`, late: p.due < today });
  // Colleagues see that someone is away, never why
  if (levelOf(user, "team")) {
    const people = getPeople();
    const { sees } = powers(user);
    for (const l of all<{ id: number; user_id: number; first: string; last: string; half: number; home: number }>("SELECT l.id, l.user_id, l.first, l.last, l.half, k.home FROM leaves l JOIN leave_kinds k ON k.id = l.kind_id WHERE l.state = 'approved' AND l.first <= ? AND l.last >= ?", last, first)) {
      const who = people.find((p) => p.id === l.user_id && p.active);
      if (!who || !(who.id === user.id || sees(who) || (who.department !== null && who.department === user.department))) continue;
      const name = who.id === user.id ? "You" : who.name;
      for (let day = l.first < first ? first : l.first; day <= l.last && day <= last; day = shift(day, 1))
        list.push({ key: `l${l.id}-${day}`, kind: "away", day, start: "", finish: "", title: l.home ? `${name}: from home` : `${name}: away${l.half ? " half a day" : ""}`, more: "", href: who.id === user.id ? "/office/leave" : "" });
    }
  }
  return list;
}
const order = { holiday: 0, away: 1, step: 2, task: 3, meeting: 4, google: 4 };
export const sortEntries = (list: Entry[]) => list.sort((a, b) => a.day.localeCompare(b.day) || Number(Boolean(a.start)) - Number(Boolean(b.start)) || a.start.localeCompare(b.start) || order[a.kind] - order[b.kind]);
