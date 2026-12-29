"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { newLetter, stopLetter } from "@/app/office/actions";
import { box, call, danger, gold, input, Message, pageTitle, plain } from "@/components/admin/ui";
import { day } from "./references";
import type { Field } from "@/lib/office/letter-templates";

export type LetterRow = { id: number; number: string; date: string; title: string; recipient: string; cancelled: string | null; by: string; byId: number; department: string };
type Template = { key: string; title: string; about: string; fields: Field[] };
type Props = { list: LetterRow[]; templates: Template[]; department: string | null; me: number; level: number; today: string };

const label = "block text-[14px] font-medium";
const hint = "mb-1.5 block";

export default function Letters({ list, templates, department, me, level, today }: Props) {
  const router = useRouter();
  const [template, setTemplate] = useState(templates[0]?.key ?? "");
  const [date, setDate] = useState(today);
  const [values, setValues] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [made, setMade] = useState<{ id: number; number: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [stopping, setStopping] = useState<number | null>(null);
  const [reason, setReason] = useState("");
  const current = templates.find((t) => t.key === template);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMade(null);
    const r = await call(() => newLetter({ template, date, values }));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setMade(r.value);
    setValues({});
    router.refresh();
  };
  const cancel = async (id: number) => {
    setBusy(true);
    setError("");
    const r = await call(() => stopLetter(id, reason));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setStopping(null);
    setReason("");
    router.refresh();
  };

  return (
    <div className="mx-auto max-w-[1100px]">
      <div className="mb-6">
        <h1 className={pageTitle}>Letters and contracts</h1>
        <p className="mt-1.5 max-w-[560px] text-soft">Make a letter with its reference number. The number is kept in the reference register.</p>
      </div>
      {!department && <p className={`${box} mb-5 px-5 py-4 text-[14px]`}>You are not in a department yet. Ask an admin to choose one for you under People.</p>}
      {department && current && (
        <form onSubmit={submit} className={`${box} mb-8 grid gap-5 p-5 md:p-7`}>
          <div className="grid gap-5 md:grid-cols-2">
            <label className={label}><span className={hint}>Kind of letter</span>
              <select value={template} onChange={(e) => { setTemplate(e.target.value); setValues({}); setError(""); }} className={input}>
                {templates.map((t) => <option key={t.key} value={t.key}>{t.title}</option>)}
              </select>
              <span className="mt-1.5 block text-[13px] text-soft">{current.about}</span>
            </label>
            <label className={label}><span className={hint}>Letter date</span>
              <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={input} />
            </label>
          </div>
          <p className="text-[13px] text-soft">Department: {department}</p>
          <div className="grid gap-5 md:grid-cols-2">
            {current.fields.map((f) => (
              <label key={f.key} className={`${label} ${f.kind === "long" ? "md:col-span-2" : ""}`}><span className={hint}>{f.label}{f.required ? "" : " (optional)"}</span>
                {f.kind === "long" ? (
                  <textarea rows={5} required={f.required} value={values[f.key] ?? ""} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} className={input} />
                ) : f.kind === "choice" ? (
                  <select required={f.required} value={values[f.key] ?? f.value ?? ""} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} className={input}>
                    <option value="">Choose</option>{f.options?.map((o) => <option key={o}>{o}</option>)}
                  </select>
                ) : (
                  <input type={f.kind === "date" ? "date" : "text"} required={f.required} value={values[f.key] ?? f.value ?? ""} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} className={input} />
                )}
              </label>
            ))}
          </div>
          {error && <Message text={error} bad />}
          {made && <p className="text-[14px]">Made {made.number}. <a href={`/office/pdf/letter?id=${made.id}`} className="text-label underline underline-offset-4">Open and print the letter</a></p>}
          <div><button type="submit" disabled={busy} className={gold}>{busy ? "Making…" : "Make letter"}</button></div>
        </form>
      )}
      {list.length > 0 ? (
        <ul className={`${box} divide-y divide-ink/10 overflow-hidden`}>
          {list.map((l) => {
            const canStop = l.cancelled === null && (level >= 3 || l.byId === me);
            return (
              <li key={l.id} className="px-5 py-3.5">
                <div className="grid gap-x-6 gap-y-1 md:grid-cols-[230px_minmax(0,1fr)_150px] md:items-center">
                  <a href={`/office/pdf/letter?id=${l.id}`} className={`font-medium tabular-nums hover:text-label [overflow-wrap:anywhere] ${l.cancelled !== null ? "text-soft line-through" : ""}`}>{l.number}</a>
                  <span className="min-w-0"><span className="block [overflow-wrap:anywhere]">{l.title}</span><span className="block text-[13px] text-soft">{l.cancelled !== null ? `Cancelled: ${l.cancelled}` : l.department}</span></span>
                  <span className="text-[13px] text-soft md:text-right">{day(l.date)}<span className="md:block">{l.by}</span></span>
                </div>
                {canStop && (stopping === l.id ? (
                  <div className="mt-3 flex flex-wrap gap-2.5">
                    <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why is it cancelled?" aria-label="Reason" className={`${input} min-w-[220px] flex-1 py-2 text-[14px]`} />
                    <button type="button" disabled={busy} onClick={() => cancel(l.id)} className={danger}>Cancel letter</button>
                    <button type="button" onClick={() => { setStopping(null); setError(""); }} className={plain}>Keep it</button>
                  </div>
                ) : (
                  <button type="button" onClick={() => { setStopping(l.id); setReason(""); setError(""); }} className="mt-2 text-[13px] text-soft underline underline-offset-4 hover:text-label">Cancel this letter</button>
                ))}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-soft">No letters yet.</p>
      )}
    </div>
  );
}
