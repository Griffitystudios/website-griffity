"use client";

import { Moment } from "./amber-says";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { box, gold, pageTitle } from "@/components/admin/ui";
import type { Load, Task } from "@/lib/office/projects";
import { Face, type Person } from "./projects";
import TaskDialog, { emptyTask, TaskLine, type Draft, type Place } from "./task";

export default function Tasks({ mine, given, load, people, projects, me, openTask }: { mine: Task[]; given: Task[]; load: Load[]; people: Person[]; projects: Place[]; me: number; openTask: number | null }) {
  const router = useRouter();
  const [tab, setTab] = useState<"mine" | "given" | "load">(openTask && !mine.some((t) => t.id === openTask) && given.some((t) => t.id === openTask) ? "given" : "mine");
  const first = [...mine, ...given].find((t) => t.id === openTask);
  const [task, setTask] = useState<Draft | null>(first ? { ...first } : null);
  const list = tab === "given" ? given : mine;
  const most = Math.max(1, ...load.map((l) => l.open));
  return (
    <div className="mx-auto max-w-[1100px]">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4"><div><h1 className={pageTitle}>Tasks</h1><p className="mt-1.5 text-soft">Your work from every project. You can give a task to anyone.</p></div><button type="button" onClick={() => setTask(emptyTask({ assigneeId: me }))} className={gold}>New task</button></div>
      <div role="tablist" aria-label="Which tasks" className="mb-4 flex flex-wrap gap-1">{([["mine", `For me ${mine.filter((t) => t.state !== "done").length || ""}`], ["given", `Given by me ${given.filter((t) => t.state !== "done").length || ""}`], ["load", "Who has how much"]] as const).map(([key, name]) => <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`rounded-[8px] px-4 py-2 text-[14px] font-medium ${tab === key ? "bg-ink/10" : "text-soft hover:text-ink"}`}>{name}</button>)}</div>
      {tab === "mine" && mine.every((t) => t.state === "done") && <div className="mb-4"><Moment pose="done" title={mine.length ? "All tasks done" : "Nothing to do"} text={mine.length ? "Nothing left for today. Go and play outside." : "No tasks for you right now. Enjoy it."} /></div>}
      {tab === "load" ? (
        <ul className={`${box} divide-y divide-ink/10`}>{load.map((l) => <li key={l.id} className="grid items-center gap-x-6 gap-y-2 px-5 py-3.5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_220px]"><span className="flex items-center gap-3"><Face name={l.name} /><span><span className="block font-medium">{l.name}</span><span className="block text-[13px] text-soft">{l.department || "No department"}</span></span></span><span className="block h-1.5 overflow-hidden rounded-full bg-ink/10"><span className={`block h-full rounded-full ${l.late ? "bg-red-500" : "bg-gold"}`} style={{ width: `${(l.open / most) * 100}%` }} /></span><span className="text-[14px] md:text-right">{l.open ? <>{l.open} open<span className="text-soft">, {l.week} this week</span>{l.late > 0 && <span className="text-red-500">, {l.late} late</span>}</> : <span className="text-soft">Free</span>}</span></li>)}</ul>
      ) : (tab === "given" || list.length > 0) && <ul className={`${box} divide-y divide-ink/10 overflow-hidden`}>{list.map((t) => <li key={t.id}><TaskLine task={t} showProject onOpen={() => setTask({ ...t })} /></li>)}{!list.length && <li className="px-5 py-10 text-center text-soft">You have not given anyone a task.</li>}</ul>}
      {task && <TaskDialog key={task.id ?? "new"} task={task} me={me} people={people} projects={projects} onClose={() => { setTask(null); if (openTask) router.replace("/office/tasks", { scroll: false }); }} />}
    </div>
  );
}
