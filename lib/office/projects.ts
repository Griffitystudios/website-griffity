import "server-only";
import { levelOf, type User } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { log } from "@/lib/cms/db";
import { all, one, run, together } from "./db";
import { notify } from "./notices";
import { getPeople, nameOf } from "./people";
import { states, statuses, type TaskState } from "./project-words";
import { today } from "./references";
import { isDay } from "./settings";
import { getClient } from "./work";

// Everyone sees the projects they are in, whatever their role. Other projects depend on the role.
// Anyone in a project can give work to anyone. The lead looks after the plan and what the client sees.

export type Project = {
  id: number; name: string; about: string; client: string; clientId: number; department: string; departmentId: number; status: string; start: string; due: string; leadId: number | null; lead: string; notes: string; shared: boolean;
  by: string; byId: number; tasks: number; done: number; late: number; people: { id: number; name: string }[]; isLate: boolean;
};
export type Task = { id: number; projectId: number | null; project: string; milestoneId: number | null; title: string; about: string; state: TaskState; priority: number; due: string; assigneeId: number | null; assignee: string; shared: boolean; by: string; byId: number; at: number; doneAt: number | null; late: boolean; checks: number; checked: number; comments: number };
export type Milestone = { id: number; title: string; about: string; due: string; shared: boolean; done: boolean; answer: "" | "asked" | "approved" | "changes"; note: string; answerBy: string | null; answerAt: number | null; tasks: number; finished: number; late: boolean };
export type Comment = { id: number; taskId: number | null; text: string; shared: boolean; client: boolean; by: string; byId: number | null; at: number };
export type ProjectFile = { id: number; name: string; size: number; taskId: number | null; shared: boolean; by: string; byId: number; at: number };
export type Event = { id: number; text: string; by: string; at: number };

const line = (value: unknown, label: string, max: number, needed = false) => {
  const clean = String(value ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  if (clean.length > max) throw new Problem(`“${label}” is too long.`);
  if (needed && !clean) throw new Problem(`“${label}” is empty.`);
  return clean;
};
const words = (value: unknown, label: string, max: number) => {
  const clean = String(value ?? "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim();
  if (clean.length > max) throw new Problem(`“${label}” is too long.`);
  return clean;
};
const date = (value: unknown, label: string) => {
  if (!value) return "";
  if (typeof value !== "string" || !isDay(value)) throw new Problem(`Choose a date for “${label}”.`);
  return value;
};
const active = (id: unknown) => {
  if (id === null || id === undefined || id === "") return null;
  const found = getPeople().find((p) => p.id === Number(id) && p.active);
  if (!found) throw new Problem("Choose someone from the list.");
  return found.id;
};

// ----- Who sees what -----

const mineSql = "p.lead_id = ?1 OR p.by_id = ?1 OR EXISTS (SELECT 1 FROM project_members m WHERE m.project_id = p.id AND m.user_id = ?1) OR EXISTS (SELECT 1 FROM tasks t WHERE t.project_id = p.id AND t.assignee_id = ?1)";
const scope = (user: User) => (levelOf(user, "work") >= 2 ? "1 = 1 OR ?1 = ?2" : levelOf(user, "work") === 1 ? `p.department_id = ?2 OR ${mineSql}` : `(${mineSql}) AND ?2 = ?2`);
type Row = { id: number; name: string; about: string; client: string; clientId: number; department: string; departmentId: number; status: string; start: string; due: string; leadId: number | null; oldLead: string; notes: string; shared: number; by: string; byId: number; tasks: number; done: number; late: number };
const select = `SELECT p.id, p.name, p.about, c.name AS client, p.client_id AS clientId, d.name AS department, p.department_id AS departmentId, p.status, p.start, p.due, p.lead_id AS leadId, p.lead AS oldLead, p.notes, p.shared, p.by, p.by_id AS byId,
 (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id) AS tasks, (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.state = 'done') AS done, (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.state <> 'done' AND t.due <> '' AND t.due < ?3) AS late
 FROM projects p JOIN clients c ON c.id = p.client_id JOIN departments d ON d.id = p.department_id`;
function shape(rows: Row[]): Project[] {
  const people = getPeople();
  const members = Map.groupBy(all<{ project_id: number; user_id: number }>("SELECT project_id, user_id FROM project_members"), (m) => m.project_id);
  return rows.map(({ oldLead, ...r }) => ({ ...r, shared: r.shared === 1, lead: nameOf(r.leadId, people) || oldLead, isLate: r.status !== "Done" && r.due !== "" && r.due < today(), people: [...new Set([...(r.leadId ? [r.leadId] : []), ...(members.get(r.id) ?? []).map((m) => m.user_id)])].map((id) => ({ id, name: nameOf(id, people) })).filter((p) => p.name) }));
}
export function listProjects(user: User, filter: { client?: number; mine?: boolean } = {}): Project[] {
  const where = filter.mine ? `(${mineSql}) AND ?2 = ?2` : scope(user);
  return shape(all<Row>(`${select} WHERE (${where})${filter.client ? ` AND p.client_id = ${Number(filter.client)}` : ""} ORDER BY p.status = 'Done', p.due = '', p.due, p.name COLLATE NOCASE`, user.id, user.department ?? -1, today()));
}
export const getProject = (user: User, id: number): Project | null => shape(all<Row>(`${select} WHERE (${scope(user)}) AND p.id = ?4`, user.id, user.department ?? -1, today(), id))[0] ?? null;
function open(user: User, id: number) {
  const project = getProject(user, id);
  if (!project) throw new Problem("This project was not found.");
  return project;
}
/** The plan, the people and what the client sees */
export const runs = (user: User, p: Project) => levelOf(user, "work") >= 2 || p.leadId === user.id || p.byId === user.id || (levelOf(user, "work") >= 1 && p.departmentId === user.department);
function lead(user: User, id: number) {
  const project = open(user, id);
  if (!runs(user, project)) throw new Problem("Only the project lead can change this.");
  return project;
}
const note = (project: number, by: string, text: string, shared = false) => run("INSERT INTO history (project_id, text, shared, by, at) VALUES (?, ?, ?, ?, ?)", project, text, shared ? 1 : 0, by, Date.now());
const crew = (p: Project) => p.people.map((x) => x.id);
const page = (id: number, tab = "") => `/office/projects/${id}${tab && `?tab=${tab}`}`;

// ----- Projects -----

export type ProjectInput = { name: string; client: number; status: string; start: string; due: string; about: string; notes: string; lead: number | null; members: number[]; shared: boolean };
export function saveProject(user: User, id: number | null, input: ProjectInput): number {
  const before = id === null ? null : lead(user, id);
  if (id === null && levelOf(user, "work") < 1) throw new Problem("Your role cannot start projects.");
  const name = line(input.name, "Name of the project", 160, true);
  const client = before && before.clientId === Number(input.client) ? { id: before.clientId, name: before.client, departmentId: before.departmentId } : getClient(user, Number(input.client));
  if (!client) throw new Problem("Choose a client.");
  if (!(statuses as readonly string[]).includes(input.status)) throw new Problem("Choose a status.");
  const start = date(input.start, "Start");
  const due = date(input.due, "Due");
  if (start && due && due < start) throw new Problem("The due date is before the start date.");
  const about = words(input.about, "About", 2000);
  const notes = words(input.notes, "Notes for us", 4000);
  const leader = Number(input.lead) === before?.leadId ? before!.leadId : active(input.lead);
  const known = new Set(before ? crew(before) : []);
  const members = [...new Set((Array.isArray(input.members) ? input.members : []).map(Number))].filter((m) => m !== leader && (known.has(m) || active(m)));
  const now = Date.now();
  const project = together(() => {
    let target = id;
    if (target === null) target = Number(run("INSERT INTO projects (client_id, department_id, name, about, status, start, due, lead_id, notes, shared, by, by_id, at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", client.id, client.departmentId, name, about, input.status, start, due, leader, notes, input.shared ? 1 : 0, user.name, user.id, now, now).lastInsertRowid);
    else run("UPDATE projects SET client_id = ?, department_id = ?, name = ?, about = ?, status = ?, start = ?, due = ?, lead_id = ?, lead = '', notes = ?, shared = ?, updated_at = ? WHERE id = ?", client.id, client.departmentId, name, about, input.status, start, due, leader, notes, input.shared ? 1 : 0, now, target);
    run("DELETE FROM project_members WHERE project_id = ?", target);
    for (const m of members) run("INSERT INTO project_members (project_id, user_id) VALUES (?, ?)", target, m);
    return target;
  });
  if (!before) note(project, user.name, "Started the project", true);
  else {
    if (before.status !== input.status) note(project, user.name, `Status: ${before.status} → ${input.status}`, true);
    if (before.due !== due) note(project, user.name, due ? `Due date is now ${due}` : "Removed the due date", true);
    if (before.leadId !== leader) note(project, user.name, leader ? `${nameOf(leader)} now leads the project` : "Removed the lead");
    if (before.shared !== input.shared) note(project, user.name, input.shared ? "The client can now see the project" : "The client can no longer see the project");
  }
  log(user.name, before ? `Changed the project ${name}` : `Started the project ${name} for ${client.name}`);
  if (leader && leader !== before?.leadId) notify([leader], user.id, `${user.name} made you the lead of ${name}`, page(project), true);
  notify(members.filter((m) => !known.has(m)), user.id, `${user.name} added you to ${name}`, page(project), true);
  return project;
}
/** Handing a project over, or bringing in more people. Anyone in the project can do this. */
export function giveProject(user: User, id: number, input: { lead?: number | null; add?: number }) {
  const project = open(user, id);
  if (input.lead !== undefined) {
    const leader = active(input.lead);
    if (!leader) throw new Problem("Choose someone from the list.");
    if (leader === project.leadId) return;
    together(() => {
      run("UPDATE projects SET lead_id = ?, lead = '', updated_at = ? WHERE id = ?", leader, Date.now(), id);
      run("DELETE FROM project_members WHERE project_id = ? AND user_id = ?", id, leader);
      if (project.leadId) run("INSERT OR IGNORE INTO project_members (project_id, user_id) VALUES (?, ?)", id, project.leadId);
    });
    note(id, user.name, `Gave the project to ${nameOf(leader)}`);
    notify([leader], user.id, `${user.name} gave you the project ${project.name}`, page(id), true);
    notify([project.leadId], user.id, `${user.name} gave ${project.name} to ${nameOf(leader)}`, page(id));
  }
  if (input.add !== undefined) {
    const person = active(input.add);
    if (!person || crew(project).includes(person)) return;
    run("INSERT OR IGNORE INTO project_members (project_id, user_id) VALUES (?, ?)", id, person);
    note(id, user.name, `Added ${nameOf(person)}`);
    notify([person], user.id, `${user.name} added you to ${project.name}`, page(id), true);
  }
}
export function leaveProject(user: User, id: number, person: number) {
  const project = open(user, id);
  if (person !== user.id && !runs(user, project)) throw new Problem("Only the project lead can take people out.");
  run("DELETE FROM project_members WHERE project_id = ? AND user_id = ?", id, person);
  note(id, user.name, person === user.id ? "Left the project" : `Took ${nameOf(person)} out`);
}
export function removeProject(user: User, id: number) {
  if (levelOf(user, "work") < 3) throw new Problem("Your role does not allow this.");
  const project = open(user, id);
  run("DELETE FROM projects WHERE id = ?", id);
  log(user.name, `Removed the project ${project.name}`);
}

// ----- Tasks -----

type TaskRow = Omit<Task, "shared" | "assignee" | "late" | "project"> & { shared: number; project: string | null };
const taskSelect = `SELECT t.id, t.project_id AS projectId, p.name AS project, t.milestone_id AS milestoneId, t.title, t.about, t.state, t.priority, t.due, t.assignee_id AS assigneeId, t.shared, t.by, t.by_id AS byId, t.at, t.done_at AS doneAt,
 (SELECT COUNT(*) FROM task_checks k WHERE k.task_id = t.id) AS checks, (SELECT COUNT(*) FROM task_checks k WHERE k.task_id = t.id AND k.done = 1) AS checked, (SELECT COUNT(*) FROM comments x WHERE x.task_id = t.id) AS comments FROM tasks t LEFT JOIN projects p ON p.id = t.project_id`;
const order = "ORDER BY t.state = 'done', t.due = '', t.due, t.priority DESC, t.id";
function shapeTasks(rows: TaskRow[]): Task[] {
  const people = getPeople();
  const now = today();
  return rows.map((t) => ({ ...t, project: t.project ?? "", shared: t.shared === 1, assignee: nameOf(t.assigneeId, people), late: t.state !== "done" && t.due !== "" && t.due < now }));
}
export const projectTasks = (project: number) => shapeTasks(all<TaskRow>(`${taskSelect} WHERE t.project_id = ? ${order}`, project));
export const myTasks = (user: User, done = false) => shapeTasks(all<TaskRow>(`${taskSelect} WHERE t.assignee_id = ? AND (t.state <> 'done' OR ?) ${order} LIMIT 300`, user.id, done ? 1 : 0));
export const givenTasks = (user: User) => shapeTasks(all<TaskRow>(`${taskSelect} WHERE t.by_id = ? AND (t.assignee_id IS NULL OR t.assignee_id <> ?) AND (t.state <> 'done' OR t.done_at > ?) ${order} LIMIT 300`, user.id, user.id, Date.now() - 7 * 86_400_000));
export function getTask(user: User, id: number): Task | null {
  const [task] = shapeTasks(all<TaskRow>(`${taskSelect} WHERE t.id = ?`, id));
  if (!task) return null;
  if (task.projectId !== null) return getProject(user, task.projectId) ? task : null;
  return task.byId === user.id || task.assigneeId === user.id || levelOf(user, "work") >= 2 ? task : null;
}
function openTask(user: User, id: number) {
  const task = getTask(user, id);
  if (!task) throw new Problem("This task was not found.");
  return task;
}
const taskPage = (t: { id: number; projectId: number | null }) => (t.projectId ? `/office/projects/${t.projectId}?task=${t.id}` : `/office/tasks?task=${t.id}`);
const stateName = (state: string) => states.find(([s]) => s === state)?.[1] ?? state;

export type TaskInput = { project: number | null; milestone: number | null; title: string; about: string; state: string; priority: number; due: string; assignee: number | null; shared: boolean };
export function saveTask(user: User, id: number | null, input: TaskInput): number {
  const before = id === null ? null : openTask(user, id);
  const project = input.project ? open(user, Number(input.project)) : null;
  const title = line(input.title, "What has to be done?", 200, true);
  const about = words(input.about, "Details", 5000);
  if (!states.some(([s]) => s === input.state)) throw new Problem("Choose where the task is.");
  const priority = [1, 2, 3].includes(Number(input.priority)) ? Number(input.priority) : 2;
  const due = date(input.due, "Due");
  const assignee = Number(input.assignee) === before?.assigneeId ? before!.assigneeId : active(input.assignee);
  const milestone = project && input.milestone ? one<{ id: number }>("SELECT id FROM milestones WHERE id = ? AND project_id = ?", Number(input.milestone), project.id)?.id ?? null : null;
  const shared = project && input.shared ? 1 : 0;
  const now = Date.now();
  const doneAt = input.state === "done" ? (before?.doneAt ?? now) : null;
  const target = id ?? Number(run("INSERT INTO tasks (project_id, milestone_id, title, about, state, priority, due, assignee_id, shared, by, by_id, at, updated_at, done_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", project?.id ?? null, milestone, title, about, input.state, priority, due, assignee, shared, user.name, user.id, now, now, doneAt).lastInsertRowid);
  if (before) {
    together(() => {
      run("UPDATE tasks SET project_id = ?, milestone_id = ?, title = ?, about = ?, state = ?, priority = ?, due = ?, assignee_id = ?, shared = ?, updated_at = ?, done_at = ? WHERE id = ?", project?.id ?? null, milestone, title, about, input.state, priority, due, assignee, shared, now, doneAt, target);
      // Comments follow a task that moves to another project; its files stay with the project they were added to
      if (before.projectId !== (project?.id ?? null)) run("UPDATE comments SET project_id = ? WHERE task_id = ?", project?.id ?? null, target);
    });
  }
  const link = taskPage({ id: target, projectId: project?.id ?? null });
  if (project) {
    if (!before) note(project.id, user.name, `Added “${title}”${assignee ? ` for ${nameOf(assignee)}` : ""}`, shared === 1);
    else {
      if (before.state !== input.state) note(project.id, user.name, `“${title}”: ${stateName(before.state)} → ${stateName(input.state)}`, shared === 1);
      if (before.assigneeId !== assignee) note(project.id, user.name, assignee ? `Gave “${title}” to ${nameOf(assignee)}` : `“${title}” has nobody now`);
      if (before.due !== due) note(project.id, user.name, due ? `“${title}” is now due ${due}` : `“${title}” has no due date now`);
    }
  }
  if (assignee && assignee !== before?.assigneeId) notify([assignee], user.id, `${user.name} gave you a task: ${title}${due ? ` (due ${due})` : ""}`, link, true);
  if (before && before.state !== input.state) told(user, { ...before, title, assigneeId: assignee }, input.state, project, link);
  return target;
}
/** Tells the right people when a task moves */
function told(user: User, task: Task, state: string, project: Project | null, link: string) {
  if (state === "review") notify([project?.leadId, task.byId], user.id, `${user.name} finished “${task.title}”. Please check it.`, link);
  else if (state === "done") notify([task.byId, task.assigneeId], user.id, `${user.name} marked “${task.title}” as done`, link);
  else if (task.state === "review" || task.state === "done") notify([task.assigneeId], user.id, `${user.name} moved “${task.title}” back to ${stateName(state)}`, link);
}
export function moveTask(user: User, id: number, state: string) {
  const task = openTask(user, id);
  if (!states.some(([s]) => s === state)) throw new Problem("Choose where the task is.");
  if (task.state === state) return;
  run("UPDATE tasks SET state = ?, updated_at = ?, done_at = ? WHERE id = ?", state, Date.now(), state === "done" ? Date.now() : null, id);
  if (task.projectId) note(task.projectId, user.name, `“${task.title}”: ${stateName(task.state)} → ${stateName(state)}`, task.shared);
  told(user, task, state, task.projectId ? getProject(user, task.projectId) : null, taskPage(task));
}
export function removeTask(user: User, id: number) {
  const task = openTask(user, id);
  const project = task.projectId ? getProject(user, task.projectId) : null;
  if (task.byId !== user.id && !(project && runs(user, project)) && levelOf(user, "work") < 3) throw new Problem("Only the person who made it, or the project lead, can remove it.");
  run("DELETE FROM tasks WHERE id = ?", id);
  if (task.projectId) note(task.projectId, user.name, `Removed “${task.title}”`);
}
export type TaskMore = { checks: { id: number; text: string; done: boolean }[]; comments: Comment[]; files: ProjectFile[] };
export function taskMore(user: User, id: number): TaskMore {
  openTask(user, id);
  return { checks: all<{ id: number; text: string; done: number }>("SELECT id, text, done FROM task_checks WHERE task_id = ? ORDER BY id", id).map((c) => ({ ...c, done: c.done === 1 })), comments: comments("task_id = ?", id), files: files("f.task_id = ?", id) };
}
export function addCheck(user: User, task: number, text: string) {
  openTask(user, task);
  if (one<{ n: number }>("SELECT COUNT(*) AS n FROM task_checks WHERE task_id = ?", task)!.n >= 50) throw new Problem("A task can have 50 steps. Make another task for the rest.");
  run("INSERT INTO task_checks (task_id, text) VALUES (?, ?)", task, line(text, "Step", 200, true));
}
export function setCheck(user: User, id: number, done: boolean | null) {
  const check = one<{ task_id: number }>("SELECT task_id FROM task_checks WHERE id = ?", id);
  if (!check) return;
  openTask(user, check.task_id);
  if (done === null) run("DELETE FROM task_checks WHERE id = ?", id);
  else run("UPDATE task_checks SET done = ? WHERE id = ?", done ? 1 : 0, id);
}

// ----- Milestones -----

export function listMilestones(project: number, onlyShared = false): Milestone[] {
  const now = today();
  return all<Omit<Milestone, "shared" | "done" | "late"> & { shared: number; done: number }>(`SELECT m.id, m.title, m.about, m.due, m.shared, m.done, m.answer, m.answer_note AS note, m.answer_by AS answerBy, m.answer_at AS answerAt, (SELECT COUNT(*) FROM tasks t WHERE t.milestone_id = m.id) AS tasks, (SELECT COUNT(*) FROM tasks t WHERE t.milestone_id = m.id AND t.state = 'done') AS finished FROM milestones m WHERE m.project_id = ?${onlyShared ? " AND m.shared = 1" : ""} ORDER BY m.due = '', m.due, m.id`, project).map((m) => ({ ...m, shared: m.shared === 1, done: m.done === 1, late: m.done !== 1 && m.due !== "" && m.due < now }));
}
export type MilestoneInput = { title: string; about: string; due: string; shared: boolean; done: boolean };
export function saveMilestone(user: User, project: number, id: number | null, input: MilestoneInput) {
  const p = lead(user, project);
  const title = line(input.title, "Name", 160, true);
  const about = words(input.about, "About", 1000);
  const due = date(input.due, "Due");
  if (id === null) {
    run("INSERT INTO milestones (project_id, title, about, due, shared, done, at) VALUES (?, ?, ?, ?, ?, ?, ?)", project, title, about, due, input.shared ? 1 : 0, input.done ? 1 : 0, Date.now());
    return note(project, user.name, `Added the milestone “${title}”`, input.shared);
  }
  const before = one<{ done: number; due: string }>("SELECT done, due FROM milestones WHERE id = ? AND project_id = ?", id, project);
  if (!before) throw new Problem("This milestone was not found.");
  run("UPDATE milestones SET title = ?, about = ?, due = ?, shared = ?, done = ? WHERE id = ?", title, about, due, input.shared ? 1 : 0, input.done ? 1 : 0, id);
  if ((before.done === 1) !== input.done) {
    note(project, user.name, input.done ? `Reached the milestone “${title}”` : `Opened the milestone “${title}” again`, input.shared);
    if (input.done) notify(crew(p), user.id, `${p.name}: “${title}” is reached`, page(project, "plan"));
  }
  if (before.due !== due) note(project, user.name, `“${title}” is now ${due ? `due ${due}` : "without a date"}`, input.shared);
}
export function removeMilestone(user: User, project: number, id: number) {
  lead(user, project);
  const found = one<{ title: string }>("SELECT title FROM milestones WHERE id = ? AND project_id = ?", id, project);
  if (!found) return;
  run("DELETE FROM milestones WHERE id = ?", id);
  note(project, user.name, `Removed the milestone “${found.title}”`);
}
/** Puts an Approve button in front of the client */
export function askClient(user: User, project: number, id: number) {
  const p = lead(user, project);
  const found = one<{ title: string }>("SELECT title FROM milestones WHERE id = ? AND project_id = ?", id, project);
  if (!found) throw new Problem("This milestone was not found.");
  if (!p.shared) throw new Problem("The client cannot see this project yet. Turn on “The client can follow this project” first.");
  run("UPDATE milestones SET shared = 1, answer = 'asked', answer_note = '', answer_by = NULL, answer_at = NULL WHERE id = ?", id);
  note(project, user.name, `Asked the client to approve “${found.title}”`, true);
}

// ----- Comments -----

const comments = (where: string, id: number) => all<Omit<Comment, "shared" | "client"> & { shared: number; client: number }>(`SELECT id, task_id AS taskId, text, shared, client, by, by_id AS byId, at FROM comments WHERE ${where} ORDER BY id`, id).map((c) => ({ ...c, shared: c.shared === 1, client: c.client === 1 }));
export const projectComments = (project: number, onlyShared = false) => comments(`project_id = ? AND task_id IS NULL${onlyShared ? " AND shared = 1" : ""}`, project);
/** Naming someone with @ also tells them */
const named = (text: string) => getPeople().filter((p) => p.active && [p.name, p.name.split(" ")[0]].some((n) => new RegExp(`@${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "iu").test(text))).map((p) => p.id);
export function addComment(user: User, target: { project?: number; task?: number }, input: { text: string; shared: boolean }) {
  const text = words(input.text, "Comment", 4000);
  if (!text) throw new Problem("Write something first.");
  if (target.task) {
    const task = openTask(user, target.task);
    run("INSERT INTO comments (project_id, task_id, text, by, by_id, at) VALUES (?, ?, ?, ?, ?, ?)", task.projectId, task.id, text, user.name, user.id, Date.now());
    return notify([task.assigneeId, task.byId, ...named(text)], user.id, `${user.name} wrote on “${task.title}”: ${text.slice(0, 90)}`, taskPage(task));
  }
  const project = open(user, Number(target.project));
  if (input.shared && !project.shared) throw new Problem("The client cannot see this project yet.");
  run("INSERT INTO comments (project_id, text, shared, by, by_id, at) VALUES (?, ?, ?, ?, ?, ?)", project.id, text, input.shared ? 1 : 0, user.name, user.id, Date.now());
  notify([...crew(project), ...named(text)], user.id, `${user.name} wrote in ${project.name}: ${text.slice(0, 90)}`, page(project.id, "talk"));
}
export function removeComment(user: User, id: number) {
  const found = one<{ by_id: number | null; client: number; project_id: number | null }>("SELECT by_id, client, project_id FROM comments WHERE id = ?", id);
  if (!found) return;
  if (found.client || (found.by_id !== user.id && levelOf(user, "work") < 3)) throw new Problem("Only the person who wrote it can remove it.");
  run("DELETE FROM comments WHERE id = ?", id);
}

// ----- Files. The upload itself is in lib/office/downloads.ts. -----

const files = (where: string, id: number) => all<Omit<ProjectFile, "shared"> & { shared: number }>(`SELECT f.id, x.name, x.size, f.task_id AS taskId, f.shared, f.by, f.by_id AS byId, f.at FROM project_files f JOIN files x ON x.id = f.file_id WHERE ${where} ORDER BY f.id DESC`, id).map((f) => ({ ...f, shared: f.shared === 1 }));
export const projectFiles = (project: number, onlyShared = false) => files(`f.project_id = ?${onlyShared ? " AND f.shared = 1" : ""}`, project);
export const mayUpload = (user: User, project: number) => open(user, project);
export function addFile(user: User, project: number, task: number | null, file: { id: string; name: string }) {
  const p = open(user, project);
  const inTask = task ? openTask(user, task) : null;
  run("INSERT INTO project_files (project_id, task_id, file_id, by, by_id, at) VALUES (?, ?, ?, ?, ?, ?)", project, inTask?.projectId === project ? inTask.id : null, file.id, user.name, user.id, Date.now());
  note(project, user.name, `Added the file ${file.name}`);
  notify(inTask ? [inTask.assigneeId, inTask.byId] : crew(p), user.id, `${user.name} added ${file.name} to ${p.name}`, page(project, "files"));
}
export function shareProjectFile(user: User, id: number, on: boolean) {
  const row = one<{ project_id: number; name: string }>("SELECT f.project_id, x.name FROM project_files f JOIN files x ON x.id = f.file_id WHERE f.id = ?", id);
  if (!row) throw new Problem("This file was not found.");
  const p = open(user, row.project_id);
  if (on && !p.shared) throw new Problem("The client cannot see this project yet.");
  run("UPDATE project_files SET shared = ? WHERE id = ?", on ? 1 : 0, id);
  note(row.project_id, user.name, on ? `Shared ${row.name} with the client` : `Stopped sharing ${row.name}`);
}
/** The file itself is cleaned up with the other unused uploads */
export function removeFile(user: User, id: number) {
  const row = one<{ project_id: number; by_id: number; name: string }>("SELECT f.project_id, f.by_id, x.name FROM project_files f JOIN files x ON x.id = f.file_id WHERE f.id = ?", id);
  if (!row) return;
  const p = open(user, row.project_id);
  if (row.by_id !== user.id && !runs(user, p)) throw new Problem("Only the person who added it, or the project lead, can remove it.");
  run("DELETE FROM project_files WHERE id = ?", id);
  note(row.project_id, user.name, `Removed the file ${row.name}`);
}
export function storedFile(user: User, id: number) {
  const row = one<{ project_id: number; id: string; name: string }>("SELECT f.project_id, x.id, x.name FROM project_files f JOIN files x ON x.id = f.file_id WHERE f.id = ?", id);
  return row && getProject(user, row.project_id) ? { id: row.id, name: row.name } : null;
}
export const getHistory = (project: number, onlyShared = false, most = 100) => all<Event>(`SELECT id, text, by, at FROM history WHERE project_id = ?${onlyShared ? " AND shared = 1" : ""} ORDER BY id DESC LIMIT ?`, project, most);

// ----- Who has how much to do -----

export type Load = { id: number; name: string; department: string; open: number; late: number; week: number; projects: number };
export function workload(): Load[] {
  const now = today();
  const week = new Date(Date.parse(`${now}T00:00:00Z`) + 7 * 86_400_000).toISOString().slice(0, 10);
  const rows = new Map(all<{ id: number; open: number; late: number; week: number; projects: number }>("SELECT assignee_id AS id, COUNT(*) AS open, SUM(due <> '' AND due < ?) AS late, SUM(due <> '' AND due BETWEEN ? AND ?) AS week, COUNT(DISTINCT project_id) AS projects FROM tasks WHERE state <> 'done' AND assignee_id IS NOT NULL GROUP BY assignee_id", now, now, week).map((r) => [r.id, r]));
  const departments = new Map(all<{ id: number; name: string }>("SELECT id, name FROM departments").map((d) => [d.id, d.name]));
  return getPeople().filter((p) => p.active).map((p) => ({ open: 0, late: 0, week: 0, projects: 0, ...rows.get(p.id), id: p.id, name: p.name, department: departments.get(p.department ?? -1) ?? "" })).sort((a, b) => b.open - a.open || a.name.localeCompare(b.name));
}

// ----- What the client does in the portal -----

export function clientComment(client: { clientId: number; clientName: string }, project: number, text: string) {
  const p = one<{ name: string; lead_id: number | null; by_id: number }>("SELECT name, lead_id, by_id FROM projects WHERE id = ? AND client_id = ? AND shared = 1", project, client.clientId);
  if (!p) throw new Problem("This project was not found.");
  const clean = words(text, "Message", 4000);
  if (!clean) throw new Problem("Write something first.");
  run("INSERT INTO comments (project_id, text, shared, client, by, at) VALUES (?, ?, 1, 1, ?, ?)", project, clean, client.clientName, Date.now());
  tellCrew(project, p, `${client.clientName} wrote in ${p.name}: ${clean.slice(0, 90)}`, "talk");
}
export function clientAnswer(client: { clientId: number; clientName: string }, milestone: number, yes: boolean, text: string) {
  const m = one<{ id: number; title: string; project_id: number; name: string; lead_id: number | null; by_id: number }>("SELECT m.id, m.title, m.project_id, p.name, p.lead_id, p.by_id FROM milestones m JOIN projects p ON p.id = m.project_id WHERE m.id = ? AND p.client_id = ? AND p.shared = 1 AND m.shared = 1 AND m.answer = 'asked'", milestone, client.clientId);
  if (!m) throw new Problem("This was already answered. Reload the page.");
  const why = words(text, "What should change?", 2000);
  if (!yes && !why) throw new Problem("Write what should change.");
  run("UPDATE milestones SET answer = ?, answer_note = ?, answer_by = ?, answer_at = ? WHERE id = ?", yes ? "approved" : "changes", why, client.clientName, Date.now(), m.id);
  note(m.project_id, client.clientName, yes ? `Approved “${m.title}”` : `Asked for changes to “${m.title}”`, true);
  tellCrew(m.project_id, m, yes ? `${client.clientName} approved “${m.title}”` : `${client.clientName} asks for changes to “${m.title}”: ${why.slice(0, 90)}`, "plan");
}
const tellCrew = (project: number, p: { lead_id: number | null; by_id: number }, text: string, tab: string) => notify([p.lead_id, p.by_id, ...all<{ user_id: number }>("SELECT user_id FROM project_members WHERE project_id = ?", project).map((m) => m.user_id)], null, text, page(project, tab), true);
