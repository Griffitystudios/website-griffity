"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { askApproval, dropComment, dropMilestone, dropProject, dropProjectFile, handProject, moveTaskTo, saveMilestoneRecord, sendComment, shareWithClient } from "@/app/office/actions";
import { ago, box, danger, Dialog, gold, input, Message, pageTitle, plain } from "@/components/admin/ui";
import { percent, states } from "@/lib/office/project-words";
import type { Comment, Event, Milestone, Project, ProjectFile, Task } from "@/lib/office/projects";
import { day, Label, Tick, useSend } from "./form";
import { Bar, Face, ProjectForm, type Person } from "./projects";
import TaskDialog, { emptyTask, TaskCard, TaskLine, type Draft } from "./task";

type Data = { project: Project; tasks: Task[]; milestones: Milestone[]; comments: Comment[]; files: ProjectFile[]; history: Event[]; people: Person[]; clients: Person[]; me: number; runs: boolean; level: number; tab: string; openTask: number | null };
const tabs = [["", "Tasks"], ["plan", "Milestones"], ["files", "Files"], ["talk", "Conversation"], ["history", "History"]] as const;
const size = (bytes: number) => (bytes > 1024 ** 2 ? `${(bytes / 1024 ** 2).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

export default function ProjectPage(data: Data) {
  const { project: p, tasks, milestones, people, me, runs } = data;
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const first = data.openTask ? tasks.find((t) => t.id === data.openTask) : undefined;
  const [task, setTask] = useState<Draft | null>(first ? { ...first } : null);
  const { busy, error, send } = useSend();
  const outside = people.filter((x) => !p.people.some((y) => y.id === x.id));
  return (
    <div className="mx-auto max-w-[1200px]">
      <p className="mb-3 text-[14px]"><Link href="/office/projects" className="text-soft hover:text-label">← Projects</Link></p>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0"><h1 className={`${pageTitle} [overflow-wrap:anywhere]`}>{p.name}</h1><p className="mt-1.5 text-soft">{p.client} · {p.department} · {p.status}{p.due && <span className={p.isLate ? "text-red-500" : ""}> · {p.isLate ? "was due" : "due"} {day(p.due)}</span>}</p></div>
        <div className="flex flex-wrap gap-2.5"><button type="button" onClick={() => setTask(emptyTask({ projectId: p.id }))} className={gold}>New task</button>{runs && <button type="button" onClick={() => setEditing(!editing)} className={plain}>{editing ? "Close" : "Change project"}</button>}<a href={`/office/pdf/project?id=${p.id}`} className={plain}>PDF</a></div>
      </div>
      {editing && <div className={`${box} mb-6 p-5 md:p-7`}><ProjectForm project={p} clients={data.clients} people={people} me={me} onDone={() => setEditing(false)} cancel={() => setEditing(false)} />{data.level >= 3 && <button type="button" disabled={busy} onClick={() => confirm(`Remove ${p.name} with all its tasks, files and comments? This cannot be undone.`) && send(() => dropProject(p.id), () => router.push("/office/projects"))} className={`${danger} mt-5`}>Remove project</button>}</div>}
      <section className={`${box} mb-6 grid gap-6 p-5 md:grid-cols-[1fr_1.4fr] md:p-7`} aria-label="Overview">
        <div>
          <p className="text-[34px] font-light leading-none text-label">{percent(p.done, p.tasks)}%</p>
          <p className="mb-3 mt-1.5 text-[14px] text-soft">{p.tasks ? `${p.done} of ${p.tasks} tasks done` : "Add tasks to see the progress"}{p.late > 0 && <span className="text-red-500"> · {p.late} late</span>}</p>
          <Bar done={p.done} all={p.tasks} />
          <p className="mt-3 text-[13px] text-soft">{p.shared ? "The client can follow this project." : "Hidden from the client."}</p>
        </div>
        <div>
          <h2 className="mb-2.5 text-[14px] font-semibold">People</h2>
          <ul className="flex flex-wrap gap-x-5 gap-y-2.5">{p.people.map((x) => <li key={x.id} className="flex items-center gap-2 text-[14.5px]"><Face name={x.name} />{x.name}{x.id === p.leadId ? <span className="text-[13px] text-label">lead</span> : (runs || x.id === me) && <button type="button" disabled={busy} onClick={() => confirm(x.id === me ? "Leave this project?" : `Take ${x.name} out of this project?`) && send(() => handProject(p.id, { out: x.id }))} aria-label={`Take ${x.name} out`} className="px-1 text-soft hover:text-red-500">×</button>}</li>)}{!p.people.length && <li className="text-[14px] text-soft">Nobody yet</li>}</ul>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <select value="" disabled={busy} aria-label="Give the project to" onChange={(e) => { const to = people.find((x) => x.id === Number(e.target.value)); if (to && confirm(`Make ${to.name} the lead of this project?`)) send(() => handProject(p.id, { lead: to.id })); }} className={`${input} !w-auto py-2 text-[14px]`}><option value="">Give project to…</option>{people.filter((x) => x.id !== p.leadId).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
            {outside.length > 0 && <select value="" disabled={busy} aria-label="Add someone" onChange={(e) => e.target.value && send(() => handProject(p.id, { add: Number(e.target.value) }))} className={`${input} !w-auto py-2 text-[14px]`}><option value="">Add someone…</option>{outside.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>}
          </div>
          {p.notes && <p className="mt-4 whitespace-pre-line text-[14px] text-soft">{p.notes}</p>}
        </div>
      </section>
      {error && <div className="mb-4"><Message bad text={error} /></div>}
      <nav aria-label="Parts of the project" className="mb-5 flex flex-wrap gap-1">{tabs.map(([key, name]) => <Link key={key} href={`/office/projects/${p.id}${key && `?tab=${key}`}`} scroll={false} aria-current={data.tab === key ? "page" : undefined} className={`rounded-[8px] px-4 py-2 text-[14px] font-medium ${data.tab === key ? "bg-ink/10" : "text-soft hover:text-ink"}`}>{name}{key === "talk" && data.comments.length > 0 && ` ${data.comments.length}`}{key === "files" && data.files.length > 0 && ` ${data.files.length}`}</Link>)}</nav>
      {data.tab === "" && <Tasks tasks={tasks} milestones={milestones} onOpen={(t) => setTask({ ...t })} onNew={(state) => setTask(emptyTask({ projectId: p.id, state }))} />}
      {data.tab === "plan" && <Plan project={p} milestones={milestones} runs={runs} />}
      {data.tab === "files" && <Files project={p} files={data.files} tasks={tasks} me={me} runs={runs} />}
      {data.tab === "talk" && <Talk project={p} comments={data.comments} me={me} />}
      {data.tab === "history" && <ul className={`${box} divide-y divide-ink/10`}>{data.history.map((h) => <li key={h.id} className="flex flex-wrap justify-between gap-x-6 px-5 py-3 text-[14.5px]"><span className="min-w-0 [overflow-wrap:anywhere]">{h.text}</span><span className="text-[13px] text-soft" suppressHydrationWarning>{h.by} · {ago(h.at)}</span></li>)}{!data.history.length && <li className="px-5 py-10 text-center text-soft">Nothing yet.</li>}</ul>}
      {task && <TaskDialog key={task.id ?? "new"} task={task} me={me} people={people} projects={[]} milestones={milestones.map((m) => ({ id: m.id, title: m.title }))} onClose={() => { setTask(null); if (data.openTask) router.replace(`/office/projects/${p.id}`, { scroll: false }); }} />}
    </div>
  );
}

function Tasks({ tasks, milestones, onOpen, onNew }: { tasks: Task[]; milestones: Milestone[]; onOpen: (t: Task) => void; onNew: (state: Task["state"]) => void }) {
  const [view, setView] = useState<"board" | "list">("board");
  const [who, setWho] = useState("");
  const [step, setStep] = useState("");
  const [over, setOver] = useState("");
  const { error, send } = useSend();
  // Shown in the new column at once, before the server answers
  const [moved, setMoved] = useState<Record<number, Task["state"]>>({});
  const list = tasks.map((t) => (moved[t.id] && moved[t.id] !== t.state ? { ...t, state: moved[t.id] } : t)).filter((t) => (!who || (who === "none" ? !t.assigneeId : t.assigneeId === Number(who))) && (!step || t.milestoneId === Number(step)));
  const names = [...new Map(tasks.filter((t) => t.assigneeId).map((t) => [t.assigneeId, t.assignee])).entries()];
  const move = async (id: number, state: Task["state"]) => { setMoved((m) => ({ ...m, [id]: state })); if (!(await send(() => moveTaskTo(id, state)))) setMoved((m) => { const rest = { ...m }; delete rest[id]; return rest; }); else setTimeout(() => setMoved((m) => { const rest = { ...m }; delete rest[id]; return rest; }), 1500); };
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2.5">
        <div className="flex rounded-[10px] border border-ink/20 p-0.5">{(["board", "list"] as const).map((x) => <button key={x} type="button" onClick={() => setView(x)} aria-pressed={view === x} className={`rounded-[8px] px-3.5 py-1.5 text-[14px] font-medium ${view === x ? "bg-ink/10" : "text-soft hover:text-ink"}`}>{x === "board" ? "Board" : "List"}</button>)}</div>
        {names.length > 0 && <select value={who} onChange={(e) => setWho(e.target.value)} aria-label="Whose tasks" className={`${input} !w-auto py-2 text-[14px]`}><option value="">Everyone</option>{names.map(([id, name]) => <option key={id} value={id!}>{name}</option>)}<option value="none">Nobody yet</option></select>}
        {milestones.length > 0 && <select value={step} onChange={(e) => setStep(e.target.value)} aria-label="Milestone" className={`${input} !w-auto py-2 text-[14px]`}><option value="">All milestones</option>{milestones.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}</select>}
      </div>
      {error && <div className="mb-3"><Message bad text={error} /></div>}
      {view === "list" ? <ul className={`${box} divide-y divide-ink/10 overflow-hidden`}>{list.map((t) => <li key={t.id}><TaskLine task={t} onOpen={() => onOpen(tasks.find((x) => x.id === t.id)!)} /></li>)}{!list.length && <li className="px-5 py-10 text-center text-soft">No tasks here.</li>}</ul> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {states.map(([state, name]) => {
            const mine = list.filter((t) => t.state === state);
            return (
              <section key={state} aria-label={name} onDragOver={(e) => { e.preventDefault(); setOver(state); }} onDragLeave={() => setOver("")} onDrop={(e) => { e.preventDefault(); setOver(""); const id = Number(e.dataTransfer.getData("text/plain")); if (id && list.find((t) => t.id === id)?.state !== state) move(id, state); }} className={`rounded-[16px] border p-3 transition-colors ${over === state ? "border-gold" : "border-ink/10"}`}>
                <div className="mb-3 flex items-center justify-between px-1"><h2 className="text-[14px] font-semibold">{name} <span className="font-normal text-soft">{mine.length}</span></h2><button type="button" onClick={() => onNew(state)} aria-label={`New task in ${name}`} className="-m-1 px-2 text-[20px] leading-none text-soft hover:text-label">+</button></div>
                <div className="space-y-2.5">{mine.map((t) => <TaskCard key={t.id} task={t} onOpen={() => onOpen(tasks.find((x) => x.id === t.id)!)} onDrag={() => {}} />)}{!mine.length && <p className="px-1 pb-2 text-[13px] text-soft">Nothing here</p>}</div>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}

function Plan({ project, milestones, runs }: { project: Project; milestones: Milestone[]; runs: boolean }) {
  const [form, setForm] = useState<{ id: number | null; title: string; about: string; due: string; shared: boolean; done: boolean } | null>(null);
  const { busy, error, setError, send } = useSend();
  return (
    <>
      {runs && <button type="button" onClick={() => { setError(""); setForm({ id: null, title: "", about: "", due: "", shared: true, done: false }); }} className={`${plain} mb-4`}>Add a milestone</button>}
      {error && !form && <div className="mb-3"><Message bad text={error} /></div>}
      {milestones.length ? <ul className="space-y-3">{milestones.map((m) => (
        <li key={m.id} className={`${box} p-5`}>
          <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
            <div className="min-w-0"><h3 className={`font-semibold [overflow-wrap:anywhere] ${m.done ? "text-soft" : ""}`}>{m.done && "✓ "}{m.title}</h3><p className="text-[13px] text-soft"><span className={m.late ? "text-red-500" : ""}>{m.due ? `${m.late ? "Was due" : "Due"} ${day(m.due)}` : "No date"}</span> · {m.shared ? "client sees it" : "only us"}</p></div>
            {runs && <div className="flex flex-wrap gap-2.5">{m.answer !== "asked" && <button type="button" disabled={busy} onClick={() => confirm(`Ask ${project.client} to approve “${m.title}”?`) && send(() => askApproval(project.id, m.id))} className={plain}>{m.answer ? "Ask again" : "Ask client to approve"}</button>}<button type="button" onClick={() => { setError(""); setForm({ ...m }); }} className={plain}>Change</button></div>}
          </div>
          {m.about && <p className="mt-2 whitespace-pre-line text-[14.5px]">{m.about}</p>}
          {m.tasks > 0 && <div className="mt-3 max-w-[360px]"><Bar done={m.finished} all={m.tasks} /><p className="mt-1.5 text-[13px] text-soft">{m.finished} of {m.tasks} tasks done</p></div>}
          {m.answer && <p className={`mt-3 text-[14px] ${m.answer === "changes" ? "text-red-500" : "text-label"}`}>{m.answer === "asked" ? "Waiting for the client to approve" : m.answer === "approved" ? `Approved by ${m.answerBy}` : `${m.answerBy} asks for changes`}{m.note && <span className="block whitespace-pre-line text-ink">{m.note}</span>}</p>}
        </li>
      ))}</ul> : <p className={`${box} px-5 py-10 text-center text-soft`}>No milestones yet. They are the big steps the client can follow, like “First design” or “Launch”.</p>}
      {form && (
        <Dialog title={form.id === null ? "Add a milestone" : "Change milestone"} onClose={() => setForm(null)}>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); send(() => saveMilestoneRecord(project.id, form.id, form), () => setForm(null)); }}>
            <Label text="Name"><input required maxLength={160} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="First design" className={input} /></Label>
            <Label text="About (optional)"><textarea rows={3} value={form.about} onChange={(e) => setForm({ ...form, about: e.target.value })} className={input} /></Label>
            <Label text="Due (optional)"><input type="date" value={form.due} onChange={(e) => setForm({ ...form, due: e.target.value })} className={input} /></Label>
            <Tick text="The client can see it" checked={form.shared} onChange={(shared) => setForm({ ...form, shared })} />
            <Tick text="Reached" checked={form.done} onChange={(done) => setForm({ ...form, done })} />
            {error && <Message bad text={error} />}
            <div className="flex gap-2.5"><button disabled={busy} className={gold}>{busy ? "Saving…" : "Save"}</button>{form.id !== null && <button type="button" disabled={busy} onClick={() => confirm("Remove this milestone? Its tasks stay.") && send(() => dropMilestone(project.id, form.id!), () => setForm(null))} className={danger}>Remove</button>}</div>
          </form>
        </Dialog>
      )}
    </>
  );
}

function Files({ project, files, tasks, me, runs }: { project: Project; files: ProjectFile[]; tasks: Task[]; me: number; runs: boolean }) {
  const router = useRouter();
  const pick = useRef<HTMLInputElement>(null);
  const [task, setTask] = useState("");
  const [part, setPart] = useState<number | null>(null);
  const [problem, setProblem] = useState("");
  const [shared, setShared] = useState<Record<number, boolean>>({});
  const { busy, error, send } = useSend();
  const upload = async (list: File[]) => {
    setProblem("");
    for (const file of list) {
      const failed = await new Promise<string>((done) => {
        const request = new XMLHttpRequest();
        request.open("POST", `/office/project-file/upload?project=${project.id}&task=${task}&name=${encodeURIComponent(file.name)}`);
        request.setRequestHeader("Content-Type", "application/octet-stream");
        request.upload.onprogress = (e) => e.lengthComputable && setPart(Math.round((e.loaded / e.total) * 100));
        request.onload = () => { try { done(request.status === 200 ? "" : JSON.parse(request.responseText).error); } catch { done("The upload did not work. Please try again."); } };
        request.onerror = () => done("The upload stopped. Check your internet and try again.");
        setPart(0);
        request.send(file);
      });
      if (failed) { setProblem(`${file.name}: ${failed}`); break; }
    }
    setPart(null);
    if (pick.current) pick.current.value = "";
    router.refresh();
  };
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2.5">
        <input ref={pick} type="file" multiple hidden onChange={(e) => upload([...(e.target.files ?? [])])} />
        <button type="button" disabled={part !== null} onClick={() => pick.current?.click()} className={gold}>{part === null ? "Add files" : `Uploading ${part}%`}</button>
        {tasks.length > 0 && <select value={task} onChange={(e) => setTask(e.target.value)} aria-label="For which task" className={`${input} !w-auto max-w-full py-2 text-[14px]`}><option value="">For the whole project</option>{tasks.filter((t) => t.state !== "done").map((t) => <option key={t.id} value={t.id}>For: {t.title.slice(0, 60)}</option>)}</select>}
        <span className="text-[13px] text-soft">Up to 50 MB each</span>
      </div>
      {(problem || error) && <div className="mb-3"><Message bad text={problem || error} /></div>}
      <ul className={`${box} divide-y divide-ink/10`}>{files.map((f) => (
        <li key={f.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-3.5">
          <span className="min-w-0"><a href={`/office/project-file/${f.id}`} className="font-medium hover:text-label [overflow-wrap:anywhere]">{f.name}</a><span className="block text-[13px] text-soft" suppressHydrationWarning>{size(f.size)} · {f.by} · {ago(f.at)}{f.taskId && ` · ${tasks.find((t) => t.id === f.taskId)?.title ?? ""}`}</span></span>
          <span className="flex items-center gap-5"><Tick text="Client sees it" checked={shared[f.id] ?? f.shared} onChange={async (on) => { setShared((x) => ({ ...x, [f.id]: on })); if (!(await send(() => shareWithClient(f.id, on)))) setShared((x) => ({ ...x, [f.id]: !on })); }} />{(runs || f.byId === me) && <button type="button" disabled={busy} onClick={() => confirm(`Remove ${f.name}?`) && send(() => dropProjectFile(f.id))} className="text-[14px] text-soft hover:text-red-500">Remove</button>}</span>
        </li>
      ))}{!files.length && <li className="px-5 py-10 text-center text-soft">No files yet.</li>}</ul>
    </>
  );
}

function Talk({ project, comments, me }: { project: Project; comments: Comment[]; me: number }) {
  const [text, setText] = useState("");
  const [shared, setShared] = useState(false);
  const { busy, error, send } = useSend();
  return (
    <div className={`${box} p-5 md:p-7`}>
      <ul className="space-y-5">{comments.map((c) => <li key={c.id} className="flex gap-3"><Face name={c.by} /><div className="min-w-0 flex-1"><p className="text-[13px] text-soft" suppressHydrationWarning><b className="font-semibold text-ink">{c.by}</b>{c.client && " (client)"} · {ago(c.at)}{c.shared && !c.client && <span className="text-label"> · client sees this</span>}{c.byId === me && <button type="button" disabled={busy} onClick={() => send(() => dropComment(c.id))} className="ml-2 underline underline-offset-4 hover:text-red-500">Remove</button>}</p><p className="mt-0.5 whitespace-pre-line [overflow-wrap:anywhere]">{c.text}</p></div></li>)}{!comments.length && <li className="py-4 text-center text-soft">Nobody has written yet.</li>}</ul>
      <form className="mt-6 space-y-3 border-t border-ink/10 pt-5" onSubmit={(e) => { e.preventDefault(); send(() => sendComment({ project: project.id }, { text, shared }), () => setText("")); }}>
        <textarea required rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={shared ? `Write to ${project.client}` : "Write to the team. Use @name to tell someone."} aria-label="Message" className={input} />
        {error && <Message bad text={error} />}
        <div className="flex flex-wrap items-center gap-5"><button disabled={busy} className={gold}>{busy ? "Sending…" : shared ? "Send to the client" : "Send to the team"}</button>{project.shared && <Tick text="The client can read this" checked={shared} onChange={setShared} />}</div>
      </form>
    </div>
  );
}
