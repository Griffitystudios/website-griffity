"use client";

import { Empty } from "./amber-says";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveProjectRecord } from "@/app/office/actions";
import { box, call, gold, input, Message, pageTitle, plain } from "@/components/admin/ui";
import { percent, statuses } from "@/lib/office/project-words";
import type { Project } from "@/lib/office/projects";
import { day, Label, Tick } from "./form";

export type Person = { id: number; name: string };
export const Bar = ({ done, all }: { done: number; all: number }) => <span className="block h-1.5 overflow-hidden rounded-full bg-ink/10" role="img" aria-label={`${percent(done, all)}% done`}><span className="block h-full rounded-full bg-gold" style={{ width: `${percent(done, all)}%` }} /></span>;
const letters = (name: string) => name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
export const Face = ({ name }: { name: string }) => <span title={name} className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-card bg-ink/15 text-[10.5px] font-semibold">{letters(name)}</span>;
export const Faces = ({ people, most = 4 }: { people: Person[]; most?: number }) => <span className="flex -space-x-1.5">{people.slice(0, most).map((p) => <Face key={p.id} name={p.name} />)}{people.length > most && <span className="inline-flex h-7 items-center rounded-full border border-card bg-ink/15 px-2 text-[10.5px] font-semibold">+{people.length - most}</span>}</span>;

export function ProjectForm({ project, clients, people, me, onDone, cancel }: { project?: Project; clients: Person[]; people: Person[]; me: number; onDone: (id: number) => void; cancel?: () => void }) {
  const router = useRouter();
  const [v, setV] = useState({ name: project?.name ?? "", client: project?.clientId ?? clients[0]?.id ?? 0, status: project?.status ?? "Running", start: project?.start ?? "", due: project?.due ?? "", about: project?.about ?? "", notes: project?.notes ?? "", lead: project ? project.leadId : (me as number | null), members: project ? project.people.map((p) => p.id).filter((id) => id !== project.leadId) : ([] as number[]), shared: project?.shared ?? true });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true); setError("");
    const r = await call(() => saveProjectRecord(project?.id ?? null, v));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    router.refresh();
    onDone(r.value);
  };
  const known = project ? [...people, ...project.people.filter((p) => !people.some((x) => x.id === p.id))] : people;
  return (
    <form onSubmit={submit} className="grid gap-5 md:grid-cols-2">
      <div className="md:col-span-2"><Label text="Name of the project"><input required value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} className={input} /></Label></div>
      <Label text="Client"><select required value={v.client} onChange={(e) => setV({ ...v, client: Number(e.target.value) })} disabled={clients.length === 1} className={input}>{clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Label>
      <Label text="Status"><select value={v.status} onChange={(e) => setV({ ...v, status: e.target.value })} className={input}>{statuses.map((s) => <option key={s}>{s}</option>)}</select></Label>
      <Label text="Start (optional)"><input type="date" value={v.start} onChange={(e) => setV({ ...v, start: e.target.value })} className={input} /></Label>
      <Label text="Due (optional)"><input type="date" value={v.due} onChange={(e) => setV({ ...v, due: e.target.value })} className={input} /></Label>
      <Label text="Who leads it?"><select value={v.lead ?? ""} onChange={(e) => setV({ ...v, lead: e.target.value ? Number(e.target.value) : null })} className={input}><option value="">Nobody yet</option>{known.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Label>
      <fieldset className="md:row-span-1"><legend className="mb-1.5 text-[14px] font-medium">Who works on it?</legend><div className="flex max-h-[132px] flex-wrap gap-x-5 gap-y-2 overflow-y-auto rounded-[10px] border border-ink/20 bg-page px-3.5 py-3">{known.filter((p) => p.id !== v.lead).map((p) => <Tick key={p.id} text={p.name} checked={v.members.includes(p.id)} onChange={(on) => setV({ ...v, members: on ? [...v.members, p.id] : v.members.filter((m) => m !== p.id) })} />)}{known.length < 2 && <span className="text-[14px] text-soft">Invite more people first.</span>}</div></fieldset>
      <div className="md:col-span-2"><Label text="About the project (optional)" help="The client can read this."><textarea rows={3} value={v.about} onChange={(e) => setV({ ...v, about: e.target.value })} className={input} /></Label></div>
      <div className="md:col-span-2"><Label text="Notes for us (optional)" help="Never shown to the client."><textarea rows={2} value={v.notes} onChange={(e) => setV({ ...v, notes: e.target.value })} className={input} /></Label></div>
      <div className="md:col-span-2"><Tick text="The client can follow this project in their portal" checked={v.shared} onChange={(shared) => setV({ ...v, shared })} /></div>
      {error && <div className="md:col-span-2"><Message text={error} bad /></div>}
      <div className="flex flex-wrap gap-3 md:col-span-2"><button disabled={busy} className={gold}>{busy ? "Saving…" : project ? "Save project" : "Start project"}</button>{cancel && <button type="button" onClick={cancel} className={plain}>Cancel</button>}</div>
    </form>
  );
}

export function ProjectRows({ projects }: { projects: Project[] }) {
  return (
    <ul className={`${box} divide-y divide-ink/10 overflow-hidden`}>
      {projects.map((p) => (
        <li key={p.id}><Link href={`/office/projects/${p.id}`} className="group grid gap-x-6 gap-y-2 px-5 py-4 md:grid-cols-[minmax(0,1fr)_150px_170px_130px] md:items-center">
          <span className="min-w-0"><span className="block font-medium group-hover:text-label [overflow-wrap:anywhere]">{p.name}</span><span className="block text-[13px] text-soft">{p.client}{p.lead && ` · led by ${p.lead}`}</span></span>
          <span className="text-[14px]">{p.status}<span className={`block text-[13px] ${p.isLate ? "text-red-500" : "text-soft"}`}>{p.due ? `${p.isLate ? "Was due" : "Due"} ${day(p.due)}` : "No due date"}</span></span>
          <span className="text-[13px] text-soft"><Bar done={p.done} all={p.tasks} /><span className="mt-1.5 block">{p.tasks ? `${p.done} of ${p.tasks} tasks` : "No tasks yet"}{p.late > 0 && <span className="text-red-500"> · {p.late} late</span>}</span></span>
          <span className="md:justify-self-end"><Faces people={p.people} /></span>
        </Link></li>
      ))}
    </ul>
  );
}

export function ProjectList({ projects, clients, people, me, mayStart }: { projects: (Project & { mine: boolean })[]; clients: Person[]; people: Person[]; me: number; mayStart: boolean }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("open");
  const [mine, setMine] = useState(false);
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const found = projects.filter((p) => (!mine || p.mine) && (status === "" || (status === "open" ? p.status !== "Done" : status === "late" ? p.isLate || p.late > 0 : p.status === status)) && words.every((w) => `${p.name} ${p.client} ${p.lead} ${p.people.map((x) => x.name).join(" ")}`.toLowerCase().includes(w)));
  return (
    <div className="mx-auto max-w-[1100px]">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div><h1 className={pageTitle}>Projects</h1><p className="mt-1.5 max-w-[560px] text-soft">Who does what, how far it is, and what is late.</p></div>
        <div className="flex flex-wrap gap-2.5">{projects.length > 0 && <a href="/office/pdf/projects" className={plain}>PDF</a>}{mayStart && clients.length > 0 && <button type="button" onClick={() => setAdding(!adding)} className={gold}>{adding ? "Close" : "New project"}</button>}</div>
      </div>
      {mayStart && clients.length === 0 && <p className={`${box} mb-5 px-5 py-4 text-[14px]`}>Add a <Link href="/office/clients" className="text-label underline underline-offset-4">client</Link> first, then start a project for them.</p>}
      {adding && <div className={`${box} mb-8 p-5 md:p-7`}><ProjectForm clients={clients} people={people} me={me} onDone={(id) => router.push(`/office/projects/${id}`)} cancel={() => setAdding(false)} /></div>}
      {projects.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2.5">
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search project, client or person" aria-label="Search" className={`${input} min-w-[200px] !w-auto flex-1 py-2 text-[14px]`} />
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Which projects" className={`${input} !w-auto py-2 text-[14px]`}><option value="open">Not done yet</option><option value="late">With something late</option><option value="">All</option>{statuses.map((s) => <option key={s}>{s}</option>)}</select>
          <Tick text="Only mine" checked={mine} onChange={setMine} />
        </div>
      )}
      {found.length ? <ProjectRows projects={found} /> : projects.length ? <p className={`${box} px-5 py-10 text-center text-soft`}>No project matches.</p> : !adding && <Empty title="No projects yet" action={mayStart && clients.length > 0 && "New project"} onAction={() => setAdding(true)} />}
    </div>
  );
}
