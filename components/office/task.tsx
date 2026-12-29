"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { LuMessageSquare, LuSquareCheckBig } from "react-icons/lu";
import { addStep, dropComment, dropTask, openTaskMore, saveTaskRecord, sendComment, setStep } from "@/app/office/actions";
import { ago, call, danger, Dialog, gold, input, Message, plain } from "@/components/admin/ui";
import { priorities, states } from "@/lib/office/project-words";
import type { Task, TaskMore } from "@/lib/office/projects";
import { day, Label, Tick } from "./form";
import { Face, type Person } from "./projects";

export type Place = { id: number; name: string };
export type Draft = Pick<Task, "projectId" | "milestoneId" | "title" | "about" | "state" | "priority" | "due" | "assigneeId" | "shared"> & { id: number | null; by?: string; byId?: number };
export const emptyTask = (over: Partial<Draft> = {}): Draft => ({ id: null, projectId: null, milestoneId: null, title: "", about: "", state: "todo", priority: 2, due: "", assigneeId: null, shared: false, ...over });

export function TaskLine({ task, onOpen, showProject }: { task: Task; onOpen: () => void; showProject?: boolean }) {
  return (
    <button type="button" onClick={onOpen} className="group grid w-full gap-x-5 gap-y-1 px-5 py-3 text-left md:grid-cols-[minmax(0,1fr)_110px_130px_150px] md:items-center">
      <span className="min-w-0"><span className={`block font-medium group-hover:text-label [overflow-wrap:anywhere] ${task.state === "done" ? "text-soft line-through" : ""}`}>{task.priority === 3 && <span className="text-red-500" title="High priority">! </span>}{task.title}</span>{showProject && <span className="block text-[13px] text-soft">{task.project || "Office task"}</span>}</span>
      <span className="text-[13.5px]">{states.find(([s]) => s === task.state)?.[1]}</span>
      <span className={`text-[13.5px] ${task.late ? "text-red-500" : "text-soft"}`}>{task.due ? day(task.due) : "No date"}</span>
      <span className="flex items-center gap-2 text-[13.5px] text-soft">{task.assignee ? <><Face name={task.assignee} /><span className="truncate">{task.assignee}</span></> : "Nobody yet"}</span>
    </button>
  );
}
export function TaskCard({ task, onOpen, onDrag }: { task: Task; onOpen: () => void; onDrag: () => void }) {
  return (
    <button type="button" draggable onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(task.id)); onDrag(); }} onClick={onOpen} className="block w-full cursor-grab rounded-[12px] border border-ink/10 bg-card p-3.5 text-left transition-colors hover:border-gold active:cursor-grabbing">
      <span className={`block text-[14.5px] font-medium leading-[1.4] [overflow-wrap:anywhere] ${task.state === "done" ? "text-soft" : ""}`}>{task.priority === 3 && <span className="text-red-500" title="High priority">! </span>}{task.title}</span>
      <span className="mt-2.5 flex items-center justify-between gap-2 text-[12.5px] text-soft">
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">{task.due && <span className={task.late ? "text-red-500" : ""}>{day(task.due, false)}</span>}{task.checks > 0 && <span className="inline-flex items-center gap-1"><LuSquareCheckBig aria-hidden />{task.checked}/{task.checks}</span>}{task.comments > 0 && <span className="inline-flex items-center gap-1"><LuMessageSquare aria-hidden />{task.comments}</span>}{task.shared && <span>Client sees it</span>}</span>
        {task.assignee && <Face name={task.assignee} />}
      </span>
    </button>
  );
}

export default function TaskDialog({ task, me, people, projects, milestones, onClose }: { task: Draft; me: number; people: Person[]; projects: Place[]; milestones?: { id: number; title: string }[]; onClose: () => void }) {
  const router = useRouter();
  const [v, setV] = useState(task);
  const [more, setMore] = useState<TaskMore | null>(null);
  const [step, setStepText] = useState("");
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const id = task.id;
  const load = useCallback(async () => { if (id === null) return; const r = await call(() => openTaskMore(id)); if (r.ok) setMore(r.value); }, [id]);
  useEffect(() => { load(); }, [load]);
  const act = async (work: () => Promise<{ ok: true; value: unknown } | { ok: false; error: string }>, then?: () => void) => {
    setBusy(true); setError("");
    const r = await call(work);
    setBusy(false);
    if (!r.ok) { load(); return setError(r.error); }
    then?.();
    router.refresh();
  };
  const save = () => act(() => saveTaskRecord(id, { project: v.projectId, milestone: v.milestoneId, title: v.title, about: v.about, state: v.state, priority: v.priority, due: v.due, assignee: v.assigneeId, shared: v.shared }), onClose);
  const known = v.assigneeId && !people.some((p) => p.id === v.assigneeId) ? [...people, { id: v.assigneeId, name: "Someone who left" }] : people;
  return (
    <Dialog title={id === null ? "New task" : "Task"} onClose={onClose} wide={id !== null}>
      <div className={id === null ? "" : "grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]"}>
        <form onSubmit={(e) => { e.preventDefault(); save(); }} className="space-y-4">
          <Label text="What has to be done?"><input required autoFocus={id === null} maxLength={200} value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} className={input} /></Label>
          <Label text="Details (optional)"><textarea rows={4} value={v.about} onChange={(e) => setV({ ...v, about: e.target.value })} className={input} /></Label>
          <div className="grid gap-4 sm:grid-cols-2">
            <Label text="Who does it?"><select value={v.assigneeId ?? ""} onChange={(e) => setV({ ...v, assigneeId: e.target.value ? Number(e.target.value) : null })} className={input}><option value="">Nobody yet</option>{known.map((p) => <option key={p.id} value={p.id}>{p.name}{p.id === me ? " (me)" : ""}</option>)}</select></Label>
            <Label text="Due (optional)"><input type="date" value={v.due} onChange={(e) => setV({ ...v, due: e.target.value })} className={input} /></Label>
            <Label text="Where is it?"><select value={v.state} onChange={(e) => setV({ ...v, state: e.target.value as Draft["state"] })} className={input}>{states.map(([s, name]) => <option key={s} value={s}>{name}</option>)}</select></Label>
            <Label text="Priority"><select value={v.priority} onChange={(e) => setV({ ...v, priority: Number(e.target.value) })} className={input}>{priorities.map(([p, name]) => <option key={p} value={p}>{name}</option>)}</select></Label>
            {milestones ? <Label text="Milestone (optional)"><select value={v.milestoneId ?? ""} onChange={(e) => setV({ ...v, milestoneId: e.target.value ? Number(e.target.value) : null })} className={input}><option value="">None</option>{milestones.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}</select></Label>
              : <Label text="Project (optional)"><select value={v.projectId ?? ""} onChange={(e) => setV({ ...v, projectId: e.target.value ? Number(e.target.value) : null, milestoneId: null })} className={input}><option value="">Office task, no project</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Label>}
          </div>
          {v.projectId !== null && <Tick text="The client can see this task" checked={v.shared} onChange={(shared) => setV({ ...v, shared })} />}
          {error && <Message bad text={error} />}
          <div className="flex flex-wrap items-center gap-2.5"><button disabled={busy} className={gold}>{busy ? "Please wait…" : id === null ? "Add task" : "Save"}</button>{id !== null && v.state !== "done" && <button type="button" disabled={busy} onClick={() => act(() => saveTaskRecord(id, { project: v.projectId, milestone: v.milestoneId, title: v.title, about: v.about, state: "done", priority: v.priority, due: v.due, assignee: v.assigneeId, shared: v.shared }), onClose)} className={plain}>Mark as done</button>}{id !== null && <button type="button" disabled={busy} onClick={() => confirm("Remove this task?") && act(() => dropTask(id), onClose)} className={danger}>Remove</button>}</div>
          {task.by && <p className="text-[13px] text-soft">Given by {task.by}</p>}
        </form>
        {id !== null && (
          <div className="space-y-7">
            <section>
              <h3 className="mb-2 text-[15px] font-semibold">Steps</h3>
              <ul className="space-y-1.5">{more?.checks.map((c) => <li key={c.id} className="group flex items-start gap-3 text-[14.5px]"><input type="checkbox" checked={c.done} aria-label={c.text} onChange={(e) => { const done = e.target.checked; setMore((m) => m && { ...m, checks: m.checks.map((x) => (x.id === c.id ? { ...x, done } : x)) }); act(() => setStep(c.id, done), load); }} className="mt-1 h-4 w-4 shrink-0 accent-gold" /><span className={`min-w-0 flex-1 [overflow-wrap:anywhere] ${c.done ? "text-soft line-through" : ""}`}>{c.text}</span><button type="button" onClick={() => act(() => setStep(c.id, null), load)} aria-label={`Remove ${c.text}`} className="px-1 text-soft hover:text-red-500">×</button></li>)}</ul>
              <form className="mt-2.5 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (step.trim()) act(() => addStep(id, step), () => { setStepText(""); load(); }); }}><input value={step} maxLength={200} onChange={(e) => setStepText(e.target.value)} placeholder="Add a step" aria-label="Add a step" className={`${input} py-2 text-[14px]`} /><button disabled={busy} className={plain}>Add</button></form>
            </section>
            {more && more.files.length > 0 && <section><h3 className="mb-2 text-[15px] font-semibold">Files</h3><ul className="space-y-1 text-[14.5px]">{more.files.map((f) => <li key={f.id}><a href={`/office/project-file/${f.id}`} className="text-label underline underline-offset-4 [overflow-wrap:anywhere]">{f.name}</a></li>)}</ul></section>}
            <section>
              <h3 className="mb-2 text-[15px] font-semibold">Comments</h3>
              <ul className="space-y-3.5">{more?.comments.map((c) => <li key={c.id} className="text-[14.5px]"><p className="text-[13px] text-soft"><b className="font-semibold text-ink">{c.by}</b> · {ago(c.at)}{c.byId === me && <button type="button" onClick={() => act(() => dropComment(c.id), load)} className="ml-2 underline underline-offset-4 hover:text-red-500">Remove</button>}</p><p className="whitespace-pre-line [overflow-wrap:anywhere]">{c.text}</p></li>)}</ul>
              <form className="mt-3 space-y-2" onSubmit={(e) => { e.preventDefault(); if (comment.trim()) act(() => sendComment({ task: id }, { text: comment, shared: false }), () => { setComment(""); load(); }); }}><textarea rows={2} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Write a comment. Use @name to tell someone." aria-label="Comment" className={`${input} text-[14px]`} /><button disabled={busy} className={plain}>Send</button></form>
            </section>
          </div>
        )}
      </div>
    </Dialog>
  );
}
