"use client";

import { Empty } from "./amber-says";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { dropClient, saveClientRecord } from "@/app/office/actions";
import { box, call, danger, gold, input, Message, pageTitle, plain } from "@/components/admin/ui";
import type { Client } from "@/lib/office/work";
import type { Project } from "@/lib/office/projects";
import { ProjectForm, ProjectRows, type Person } from "./projects";

const label = "block text-[14px] font-medium";
const hint = "mb-1.5 block";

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
      ) : clients.length ? <p className="text-soft">No client matches.</p> : !adding && <Empty title="No clients yet" action={hasDepartment && "New client"} onAction={() => setAdding(true)} />}
    </div>
  );
}

export function ClientDetail({ client, projects, people, me, departments, level, statement }: { client: Client; statement: boolean; projects: Project[]; people: Person[]; me: number; departments: { id: number; name: string }[]; level: number }) {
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
        <div className="flex flex-wrap gap-3">
          {statement && <a href={`/office/pdf/statement?id=${client.id}`} className={plain}>Statement as PDF</a>}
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
      {newProject && <div className={`${box} mb-5 p-5 md:p-7`}><ProjectForm people={people} me={me} clients={[{ id: client.id, name: client.name }]} onDone={(id) => router.push(`/office/projects/${id}`)} cancel={() => setNewProject(false)} /></div>}
      {projects.length ? <ProjectRows projects={projects} /> : <p className="text-soft">No projects for this client yet.</p>}
    </div>
  );
}
