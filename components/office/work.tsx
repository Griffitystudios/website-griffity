"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { dropClient, dropProject, saveClientRecord, saveProjectRecord } from "@/app/office/actions";
import { box, call, danger, gold, input, Message, pageTitle, plain } from "@/components/admin/ui";
import type { Client, Project } from "@/lib/office/work";
import { day } from "./references";

const statuses = ["Not started", "Running", "Waiting for client", "On hold", "Done"];
const label = "block text-[14px] font-medium";
const hint = "mb-1.5 block";
const shortDay = (value: string) => (value ? day(value) : "–");

function Field({ text, children, wide }: { text: string; children: React.ReactNode; wide?: boolean }) {
  return <label className={`${label} ${wide ? "md:col-span-2" : ""}`}><span className={hint}>{text}</span>{children}</label>;
}

type ClientValues = { name: string; contact: string; email: string; phone: string; address: string; pan: string; notes: string; department: string };
function ClientForm({ client, departments, level, onDone, cancel }: { client?: Client; departments: { id: number; name: string }[]; level: number; onDone: (id: number) => void; cancel?: () => void }) {
  const router = useRouter();
  const [v, setV] = useState<ClientValues>({ name: client?.name ?? "", contact: client?.contact ?? "", email: client?.email ?? "", phone: client?.phone ?? "", address: client?.address ?? "", pan: client?.pan ?? "", notes: client?.notes ?? "", department: String(client?.departmentId ?? departments[0]?.id ?? "") });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (key: keyof ClientValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setV({ ...v, [key]: e.target.value });
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true); setError("");
    const r = await call(() => saveClientRecord(client?.id ?? null, { ...v, department: Number(v.department) || undefined }));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    router.refresh();
    onDone(r.value);
  };
  return (
    <form onSubmit={submit} className="grid gap-5 md:grid-cols-2">
      <Field text="Company or person"><input required value={v.name} onChange={set("name")} className={input} /></Field>
      <Field text="Contact person (optional)"><input value={v.contact} onChange={set("contact")} className={input} /></Field>
      <Field text="Email (optional)"><input type="email" value={v.email} onChange={set("email")} className={input} /></Field>
      <Field text="Phone (optional)"><input value={v.phone} onChange={set("phone")} className={input} /></Field>
      <Field text="Address (optional)" wide><input value={v.address} onChange={set("address")} className={input} /></Field>
      <Field text="PAN (optional, digits only)"><input inputMode="numeric" value={v.pan} onChange={set("pan")} className={input} /></Field>
      {!client && level >= 2 && <Field text="Department"><select value={v.department} onChange={set("department")} className={input}>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></Field>}
      <Field text="Notes (optional)" wide><textarea rows={3} value={v.notes} onChange={set("notes")} className={input} /></Field>
      {error && <div className="md:col-span-2"><Message text={error} bad /></div>}
      <div className="flex flex-wrap gap-3 md:col-span-2">
        <button type="submit" disabled={busy} className={gold}>{busy ? "Saving…" : client ? "Save client" : "Add client"}</button>
        {cancel && <button type="button" onClick={cancel} className={`${danger.replace("text-red-500", "text-soft")}`}>Cancel</button>}
      </div>
    </form>
  );
}

export function ClientList({ clients, departments, level, hasDepartment }: { clients: Client[]; departments: { id: number; name: string }[]; level: number; hasDepartment: boolean }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState("");
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const found = clients.filter((c) => words.every((w) => `${c.name} ${c.contact} ${c.email} ${c.department}`.toLowerCase().includes(w)));
  return (
    <div className="mx-auto max-w-[1100px]">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div><h1 className={pageTitle}>Clients</h1><p className="mt-1.5 max-w-[560px] text-soft">Everyone we work for. Each client has its projects.</p></div>
        {hasDepartment && <button type="button" onClick={() => setAdding(!adding)} className={gold}>{adding ? "Close" : "New client"}</button>}
      </div>
      {!hasDepartment && <p className={`${box} mb-5 px-5 py-4 text-[14px]`}>You are not in a department yet. Ask an admin to choose one for you under People.</p>}
      {adding && <div className={`${box} mb-8 p-5 md:p-7`}><ClientForm departments={departments} level={level} onDone={(id) => { setAdding(false); router.push(`/office/clients/${id}`); }} cancel={() => setAdding(false)} /></div>}
      {clients.length > 0 && <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, contact or email" aria-label="Search" className={`${input} mb-4 py-2 text-[14px]`} />}
      {found.length ? (
        <ul className={`${box} divide-y divide-ink/10 overflow-hidden`}>
          {found.map((c) => (
            <li key={c.id}><Link href={`/office/clients/${c.id}`} className="grid gap-x-6 gap-y-1 px-5 py-3.5 hover:text-label md:grid-cols-[minmax(0,1fr)_200px_120px] md:items-center">
              <span className="min-w-0"><span className="block font-medium [overflow-wrap:anywhere]">{c.name}</span><span className="block text-[13px] text-soft">{[c.contact, c.email].filter(Boolean).join(" · ") || c.department}</span></span>
              <span className="text-[13px] text-soft">{c.department}</span>
              <span className="text-[13px] text-soft md:text-right">{c.projects} {c.projects === 1 ? "project" : "projects"}</span>
            </Link></li>
          ))}
        </ul>
      ) : <p className="text-soft">{clients.length ? "No client matches." : "No clients yet."}</p>}
    </div>
  );
}

export function ClientDetail({ client, projects, departments, level }: { client: Client; projects: Project[]; departments: { id: number; name: string }[]; level: number }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [newProject, setNewProject] = useState(false);
  const [error, setError] = useState("");
  const remove = async () => {
    if (!confirm(`Remove ${client.name}? This cannot be undone.`)) return;
    const r = await call(() => dropClient(client.id));
    if (!r.ok) return setError(r.error);
    router.push("/office/clients");
  };
  return (
    <div className="mx-auto max-w-[1100px]">
      <p className="mb-3 text-[14px]"><Link href="/office/clients" className="text-soft hover:text-label">← Clients</Link></p>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div><h1 className={pageTitle}>{client.name}</h1><p className="mt-1.5 text-soft">{client.department}{client.contact && ` · ${client.contact}`}</p></div>
        <div className="flex gap-3">
          <button type="button" onClick={() => { setEditing(!editing); setError(""); }} className={gold.replace("bg-gold", "bg-page").replace("border-gold", "border-ink/20").replace("text-navy", "text-ink")}>{editing ? "Close" : "Change client"}</button>
          {level >= 3 && client.projects === 0 && <button type="button" onClick={remove} className={danger}>Remove</button>}
        </div>
      </div>
      {error && <div className="mb-5"><Message text={error} bad /></div>}
      {editing ? <div className={`${box} mb-8 p-5 md:p-7`}><ClientForm client={client} departments={departments} level={level} onDone={() => setEditing(false)} cancel={() => setEditing(false)} /></div> : (
        <div className={`${box} mb-8 grid gap-4 p-5 text-[15px] md:grid-cols-2 md:p-7`}>
          {[["Email", client.email], ["Phone", client.phone], ["Address", client.address], ["PAN", client.pan], ["Notes", client.notes]].map(([k, v]) => <p key={k} className={k === "Notes" || k === "Address" ? "md:col-span-2" : ""}><span className="block text-[13px] text-soft">{k}</span>{v || "–"}</p>)}
        </div>
      )}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[20px] font-semibold">Projects</h2>
        <button type="button" onClick={() => setNewProject(!newProject)} className={gold}>{newProject ? "Close" : "New project"}</button>
      </div>
      {newProject && <div className={`${box} mb-5 p-5 md:p-7`}><ProjectForm clients={[{ id: client.id, name: client.name }]} fixedClient={client.id} onDone={() => setNewProject(false)} cancel={() => setNewProject(false)} /></div>}
      {projects.length ? <ProjectRows projects={projects} clients={[{ id: client.id, name: client.name }]} level={level} /> : <p className="text-soft">No projects for this client yet.</p>}
    </div>
  );
}

type ProjectValues = { name: string; client: string; status: string; start: string; due: string; lead: string; notes: string };
function ProjectForm({ project, clients, fixedClient, onDone, cancel }: { project?: Project; clients: { id: number; name: string }[]; fixedClient?: number; onDone: () => void; cancel?: () => void }) {
  const router = useRouter();
  const [v, setV] = useState<ProjectValues>({ name: project?.name ?? "", client: String(project?.clientId ?? fixedClient ?? clients[0]?.id ?? ""), status: project?.status ?? "Not started", start: project?.start ?? "", due: project?.due ?? "", lead: project?.lead ?? "", notes: project?.notes ?? "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (key: keyof ProjectValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setV({ ...v, [key]: e.target.value });
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true); setError("");
    const r = await call(() => saveProjectRecord(project?.id ?? null, { ...v, client: Number(v.client) }));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    router.refresh();
    onDone();
  };
  return (
    <form onSubmit={submit} className="grid gap-5 md:grid-cols-2">
      <Field text="Name of the project" wide><input required value={v.name} onChange={set("name")} className={input} /></Field>
      <Field text="Client"><select required value={v.client} onChange={set("client")} disabled={fixedClient !== undefined} className={input}>{clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
      <Field text="Status"><select value={v.status} onChange={set("status")} className={input}>{statuses.map((s) => <option key={s}>{s}</option>)}</select></Field>
      <Field text="Start (optional)"><input type="date" value={v.start} onChange={set("start")} className={input} /></Field>
      <Field text="Due (optional)"><input type="date" value={v.due} onChange={set("due")} className={input} /></Field>
      <Field text="Project lead (optional)"><input value={v.lead} onChange={set("lead")} className={input} /></Field>
      <Field text="Notes (optional)"><input value={v.notes} onChange={set("notes")} className={input} /></Field>
      {error && <div className="md:col-span-2"><Message text={error} bad /></div>}
      <div className="flex flex-wrap gap-3 md:col-span-2">
        <button type="submit" disabled={busy} className={gold}>{busy ? "Saving…" : project ? "Save project" : "Add project"}</button>
        {cancel && <button type="button" onClick={cancel} className={danger.replace("text-red-500", "text-soft")}>Cancel</button>}
      </div>
    </form>
  );
}

function ProjectRows({ projects, clients, level }: { projects: Project[]; clients: { id: number; name: string }[]; level: number }) {
  const router = useRouter();
  const [editing, setEditing] = useState<number | null>(null);
  const [error, setError] = useState("");
  const remove = async (p: Project) => {
    if (!confirm(`Remove the project ${p.name}?`)) return;
    const r = await call(() => dropProject(p.id));
    if (!r.ok) return setError(r.error);
    router.refresh();
  };
  return (
    <div>
      {error && <div className="mb-4"><Message text={error} bad /></div>}
      <ul className={`${box} divide-y divide-ink/10 overflow-hidden`}>
        {projects.map((p) => (
          <li key={p.id} className="px-5 py-3.5">
            <div className="grid gap-x-6 gap-y-1 md:grid-cols-[minmax(0,1fr)_170px_200px] md:items-center">
              <span className="min-w-0"><span className="block font-medium [overflow-wrap:anywhere]">{p.name}</span><span className="block text-[13px] text-soft">{p.client} · {p.department}{p.lead && ` · ${p.lead}`}</span></span>
              <span className="text-[14px]">{p.status}</span>
              <span className="text-[13px] text-soft md:text-right">{p.start ? `${shortDay(p.start)} to ${shortDay(p.due)}` : p.due ? `Due ${shortDay(p.due)}` : "No dates"}</span>
            </div>
            {editing === p.id ? (
              <div className="mt-4"><ProjectForm project={p} clients={clients} fixedClient={clients.length === 1 ? clients[0].id : undefined} onDone={() => setEditing(null)} cancel={() => setEditing(null)} /></div>
            ) : (
              <div className="mt-2 flex gap-4 text-[13px] text-soft">
                <button type="button" onClick={() => { setEditing(p.id); setError(""); }} className="underline underline-offset-4 hover:text-label">Change</button>
                {level >= 3 && <button type="button" onClick={() => remove(p)} className="underline underline-offset-4 hover:text-red-500">Remove</button>}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ProjectList({ projects, clients, level }: { projects: Project[]; clients: { id: number; name: string }[]; level: number }) {
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const found = projects.filter((p) => (!status || p.status === status) && words.every((w) => `${p.name} ${p.client} ${p.lead} ${p.department}`.toLowerCase().includes(w)));
  return (
    <div className="mx-auto max-w-[1100px]">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div><h1 className={pageTitle}>Projects</h1><p className="mt-1.5 max-w-[560px] text-soft">All projects, with their client, status and dates.</p></div>
        {clients.length > 0 && <button type="button" onClick={() => setAdding(!adding)} className={gold}>{adding ? "Close" : "New project"}</button>}
      </div>
      {clients.length === 0 && <p className={`${box} mb-5 px-5 py-4 text-[14px]`}>Add a client first, then its projects.</p>}
      {adding && <div className={`${box} mb-8 p-5 md:p-7`}><ProjectForm clients={clients} onDone={() => setAdding(false)} cancel={() => setAdding(false)} /></div>}
      {projects.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2.5">
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search project, client or lead" aria-label="Search" className={`${input} min-w-[220px] flex-1 py-2 text-[14px]`} />
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status" className={`${input} !w-auto py-2 text-[14px]`}><option value="">All statuses</option>{statuses.map((s) => <option key={s}>{s}</option>)}</select>
        </div>
      )}
      {found.length ? <ProjectRows projects={found} clients={clients} level={level} /> : <p className="text-soft">{projects.length ? "No project matches." : "No projects yet."}</p>}
    </div>
  );
}
