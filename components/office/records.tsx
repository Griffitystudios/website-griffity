"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { dropRecordItem, saveRecordItem } from "@/app/office/actions";
import { box, call, danger, gold, input, Message, pageTitle } from "@/components/admin/ui";
import { kinds } from "@/lib/office/record-kinds";
import { day } from "./references";

export type RecordView = { id: number; title: string; data: Record<string, string>; department: string | null; departmentId: number | null; by: string };
const label = "block text-[14px] font-medium";
const hint = "mb-1.5 block";

function Field({ text, children, wide }: { text: string; children: React.ReactNode; wide?: boolean }) {
  return <label className={`${label} ${wide ? "md:col-span-2" : ""}`}><span className={hint}>{text}</span>{children}</label>;
}

function RecordForm({ kind, level, row, onDone, cancel }: { kind: string; level: number; row?: RecordView; onDone: () => void; cancel?: () => void }) {
  const router = useRouter();
  const def = kinds[kind];
  const [title, setTitle] = useState(row?.title ?? "");
  const [data, setData] = useState<Record<string, string>>(() => Object.fromEntries(def.fields.map((f) => [f.key, row?.data[f.key] ?? ""])));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true); setError("");
    const r = await call(() => saveRecordItem(kind, row?.id ?? null, { title, data }));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    router.refresh();
    onDone();
  };
  return (
    <form onSubmit={submit} className="grid gap-5 md:grid-cols-2">
      <Field text={def.titleLabel} wide><input required value={title} onChange={(e) => setTitle(e.target.value)} className={input} /></Field>
      {def.fields.map((f) => {
        const set = (value: string) => setData({ ...data, [f.key]: value });
        const options = f.options?.filter((o) => !(f.key === "audience" && o === "Everyone" && level < 2));
        return (
          <Field key={f.key} text={f.required ? f.label : `${f.label} (optional)`} wide={f.kind === "long"}>
            {f.kind === "long" ? <textarea rows={4} value={data[f.key]} onChange={(e) => set(e.target.value)} className={input} />
              : f.kind === "choice" ? <select value={data[f.key]} onChange={(e) => set(e.target.value)} className={input}><option value="">Choose</option>{options?.map((o) => <option key={o} value={o}>{o}</option>)}</select>
              : <input type={f.kind === "date" ? "date" : "text"} value={data[f.key]} onChange={(e) => set(e.target.value)} className={input} />}
          </Field>
        );
      })}
      {error && <div className="md:col-span-2"><Message text={error} bad /></div>}
      <div className="flex flex-wrap gap-3 md:col-span-2">
        <button type="submit" disabled={busy} className={gold}>{busy ? "Saving…" : row ? "Save changes" : "Save"}</button>
        {cancel && <button type="button" onClick={cancel} className={danger.replace("text-red-500", "text-soft")}>Cancel</button>}
      </div>
    </form>
  );
}

function summary(kind: string, row: RecordView) {
  return [
    row.department ?? "Everyone",
    kind === "meeting" && row.data.date && day(row.data.date),
    kind === "asset" && row.data.status,
    kind === "asset" && row.data.assigned && `with ${row.data.assigned}`,
    kind === "announcement" && row.data.pinned === "Yes" && "Pinned",
    kind === "sop" && row.data.version && `version ${row.data.version}`,
    row.by,
  ].filter(Boolean).join(" · ");
}

export function RecordList({ kind, rows, level, hasDepartment }: { kind: string; rows: RecordView[]; level: number; hasDepartment: boolean }) {
  const router = useRouter();
  const def = kinds[kind];
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [error, setError] = useState("");
  const canAdd = hasDepartment || (kind === "announcement" && level >= 2);
  const remove = async (row: RecordView) => {
    if (!window.confirm(`Remove “${row.title}”?`)) return;
    setError("");
    const r = await call(() => dropRecordItem(kind, row.id));
    if (!r.ok) return setError(r.error);
    router.refresh();
  };
  return (
    <div className="mx-auto max-w-[1100px]">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div><h1 className={pageTitle}>{def.plural}</h1><p className="mt-1.5 max-w-[560px] text-soft">{def.about}</p></div>
        {canAdd && <button type="button" onClick={() => { setAdding(!adding); setEditing(null); }} className={gold}>{adding ? "Close" : `New ${def.label.toLowerCase()}`}</button>}
      </div>
      {!hasDepartment && <p className={`${box} mb-5 px-5 py-4 text-[14px]`}>You are not in a department yet. Ask an admin to choose one for you under People.</p>}
      {error && <div className="mb-4"><Message text={error} bad /></div>}
      {adding && <div className={`${box} mb-8 p-5 md:p-7`}><RecordForm kind={kind} level={level} onDone={() => setAdding(false)} cancel={() => setAdding(false)} /></div>}
      {rows.length ? (
        <ul className={`${box} divide-y divide-ink/10 overflow-hidden`}>
          {rows.map((row) => (
            <li key={row.id} className="px-5 py-4">
              {editing === row.id ? <RecordForm kind={kind} level={level} row={row} onDone={() => setEditing(null)} cancel={() => setEditing(null)} /> : (
                <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium [overflow-wrap:anywhere]">{row.title}</p>
                    <p className="mt-0.5 text-[13px] text-soft">{summary(kind, row)}</p>
                    {kind === "announcement" && <p className="mt-2 whitespace-pre-line text-[15px]">{row.data.body}</p>}
                    {kind === "sop" && row.data.body && <p className="mt-2 whitespace-pre-line text-[15px]">{row.data.body}</p>}
                    {kind === "meeting" && row.data.notes && <p className="mt-2 whitespace-pre-line text-[15px]">{row.data.notes}</p>}
                  </div>
                  <div className="flex gap-5 text-[14px]">
                    {(level >= 2 || row.departmentId !== null) && <button type="button" onClick={() => { setEditing(row.id); setAdding(false); }} className="text-label hover:underline">Edit</button>}
                    {level >= 3 && <button type="button" onClick={() => remove(row)} className={`${danger} text-[14px]`}>Remove</button>}
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : <p className={`${box} px-5 py-10 text-center text-soft`}>Nothing here yet.</p>}
    </div>
  );
}
