"use client";

import { Empty } from "./amber-says";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { editReference, newReference, nextReference, stopReference } from "@/app/office/actions";
import { box, call, danger, Dialog, gold, input, Message, pageTitle, plain } from "@/components/admin/ui";
import type { Reference } from "@/lib/office/references";
import Copy from "./copy";

type Props = { list: Reference[]; departments: { id: number; name: string; code: string }[]; types: { code: string; name: string }[]; mine: number | null; me: number; level: number; today: string };
export const day = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const Label = ({ text, children }: { text: string; children: React.ReactNode }) => <label className="block text-[14px] font-medium"><span className="mb-1.5 block">{text}</span>{children}</label>;

export default function References({ list, departments, types, mine, me, level, today }: Props) {
  const router = useRouter();
  const empty = { department: departments.find((d) => d.id === mine)?.id ?? (departments.length === 1 ? departments[0].id : 0), type: types[0]?.code ?? "", date: today, title: "", recipient: "", note: "", count: "", old: false };
  const [form, setForm] = useState<typeof empty | null>(null);
  const [next, setNext] = useState("");
  const [made, setMade] = useState<Reference | null>(null);
  const [open, setOpen] = useState<Reference | null>(null);
  const [reason, setReason] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState({ department: "", type: "", year: "" });
  const [shown, setShown] = useState(50);

  // Shows the coming number while the form is filled in
  const key = form && form.department && form.type && form.date && !form.old ? [form.department, form.type, form.date].join("|") : "";
  useEffect(() => {
    setNext("");
    if (!key) return;
    let current = true;
    const [department, type, date] = key.split("|");
    call(() => nextReference({ department: Number(department), type, date })).then((r) => current && setNext(r.ok ? r.value : ""));
    return () => { current = false; };
  }, [key]);

  const run = async (work: () => Promise<{ ok: true; value: Reference } | { ok: false; error: string }>, then: (value: Reference) => void) => {
    setBusy(true);
    setError("");
    const r = await call(work);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    then(r.value);
    router.refresh();
  };
  const close = () => { setForm(null); setOpen(null); setReason(null); setError(""); };

  const years = useMemo(() => [...new Set(list.map((r) => r.year))].sort((a, b) => b - a), [list]);
  const usedDepartments = useMemo(() => [...new Set(list.map((r) => r.department))].sort(), [list]);
  const usedTypes = useMemo(() => [...new Set(list.map((r) => r.type))].sort(), [list]);
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const found = list.filter((r) => (!filter.department || r.department === filter.department) && (!filter.type || r.type === filter.type) && (!filter.year || r.year === Number(filter.year)) && words.every((w) => `${r.number} ${r.title} ${r.recipient} ${r.note} ${r.by}`.toLowerCase().includes(w)));
  const small = `${input} !w-auto max-w-full py-2 text-[14px]`;
  const pick = (name: keyof typeof filter, label: string, options: (string | number)[]) => options.length > 1 && <select aria-label={label} value={filter[name]} onChange={(e) => { setFilter({ ...filter, [name]: e.target.value }); setShown(50); }} className={small}><option value="">{label}</option>{options.map((o) => <option key={o}>{o}</option>)}</select>;

  return (
    <div className="mx-auto max-w-[1100px]">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div><h1 className={pageTitle}>Reference numbers</h1><p className="mt-1.5 max-w-[560px] text-soft">Make a number for every paper that leaves the office. The list keeps what each number was used for.</p></div>
        {departments.length > 0 && types.length > 0 && <button type="button" onClick={() => { setMade(null); setForm(empty); }} className={gold}>New number</button>}
      </div>
      {departments.length === 0 && <p className={`${box} mb-5 px-5 py-4 text-[14px]`}>You are not in a department yet. Ask an admin to choose one for you under People.</p>}
      {list.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2.5">
          <input type="search" value={search} onChange={(e) => { setSearch(e.target.value); setShown(50); }} placeholder="Search number, purpose or name" aria-label="Search" className={`${input} min-w-[220px] flex-1 py-2 text-[14px]`} />
          {pick("department", "All departments", usedDepartments)}{pick("type", "All types", usedTypes)}{pick("year", "All years", years)}
          <a href="/office/pdf/references" className={plain}>PDF</a>
          <a href="/office/references.csv" download className={plain}>Excel file</a>
        </div>
      )}
      {found.length ? (
        <ul className={`${box} divide-y divide-ink/10 overflow-hidden`}>
          {found.slice(0, shown).map((r) => (
            <li key={r.id}>
              <button type="button" onClick={() => setOpen({ ...r })} className="group grid w-full gap-x-6 gap-y-1 px-5 py-3.5 text-left md:grid-cols-[230px_minmax(0,1fr)_150px] md:items-center">
                <span className={`font-medium tabular-nums group-hover:text-label [overflow-wrap:anywhere] ${r.cancelled !== null ? "text-soft line-through" : ""}`}>{r.number}</span>
                <span className="min-w-0"><span className="block [overflow-wrap:anywhere]">{r.title}</span><span className="block text-[13px] text-soft">{r.cancelled !== null ? `Cancelled: ${r.cancelled}` : r.recipient ? `For ${r.recipient}` : r.department}</span></span>
                <span className="text-[13px] text-soft md:text-right">{day(r.date)}<span className="md:block"><span className="md:hidden"> · </span>{r.by}</span></span>
              </button>
            </li>
          ))}
        </ul>
      ) : list.length ? <p className={`${box} px-5 py-10 text-center text-soft`}>Nothing found.</p> : <Empty title="No numbers yet" text="Amber's folder is empty. The first number will end with 01." action={departments.length > 0 && types.length > 0 && "New number"} onAction={() => { setMade(null); setForm(empty); }} />}
      {found.length > shown && <button type="button" onClick={() => setShown(shown + 100)} className={`${plain} mt-4`}>Show more ({found.length - shown})</button>}

      {form && (
        <Dialog title={made ? "Your number is ready" : "New reference number"} onClose={close}>
          {made ? (
            <div>
              <p className="select-all text-[24px] font-semibold leading-tight text-label [overflow-wrap:anywhere]">{made.number}</p>
              <p className="mt-2 text-soft">{made.title}{made.recipient && `, for ${made.recipient}`}</p>
              <div className="mt-5 flex flex-wrap gap-2.5"><Copy main text={made.number} label="Copy number" /><button type="button" onClick={() => { setMade(null); setForm({ ...empty, department: form.department, type: form.type }); }} className={plain}>Make another</button></div>
            </div>
          ) : (
            <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(() => newReference({ ...form, count: form.old ? Number(form.count) : null }), setMade); }}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Label text="Department"><select required value={form.department || ""} onChange={(e) => setForm({ ...form, department: Number(e.target.value) })} className={input}><option value="" disabled>Choose</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.code})</option>)}</select></Label>
                <Label text="Kind of paper"><select required value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className={input}>{types.map((t) => <option key={t.code} value={t.code}>{t.name} ({t.code})</option>)}</select></Label>
              </div>
              <Label text="What is it for?"><input required maxLength={200} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Proposal for the new website" className={input} /></Label>
              <div className="grid gap-4 sm:grid-cols-2">
                <Label text="Sent to (optional)"><input maxLength={160} value={form.recipient} onChange={(e) => setForm({ ...form, recipient: e.target.value })} placeholder="Client or office" className={input} /></Label>
                <Label text="Date on the paper"><input required type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={input} /></Label>
              </div>
              <Label text="Note (optional)"><textarea rows={2} maxLength={500} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className={input} /></Label>
              {level >= 3 && <label className="flex items-center gap-3 text-[14px]"><input type="checkbox" checked={form.old} onChange={(e) => setForm({ ...form, old: e.target.checked })} className="h-4 w-4 accent-gold" />This paper already has a number</label>}
              {form.old ? <Label text="Last part of the old number"><input required type="number" min={1} max={99999} value={form.count} onChange={(e) => setForm({ ...form, count: e.target.value })} placeholder="7" className={`${input} max-w-[140px]`} /></Label>
                : <p className="rounded-[10px] border border-ink/15 px-4 py-3" aria-live="polite"><span className="block text-[13px] text-soft">It will be</span><span className="block min-h-[27px] text-[18px] font-semibold text-label [overflow-wrap:anywhere]">{next || "…"}</span></p>}
              {error && <Message bad text={error} />}
              <button disabled={busy} className={gold}>{busy ? "Please wait…" : form.old ? "Add to the list" : "Make number"}</button>
            </form>
          )}
        </Dialog>
      )}

      {open && (() => {
        const canEdit = open.cancelled === null && (level >= 2 || open.byId === me);
        const canCancel = open.cancelled === null && (level >= 3 || open.byId === me);
        return (
          <Dialog title={open.number} onClose={close}>
            <p className="text-[14px] text-soft">{open.department} · {day(open.date)} · made by {open.by}</p>
            {open.cancelled !== null && <p className="mt-3 rounded-[10px] border border-ink/15 px-4 py-3">Cancelled: {open.cancelled}</p>}
            {reason !== null ? (
              <form className="mt-4 space-y-4" onSubmit={(e) => { e.preventDefault(); run(() => stopReference(open.id, reason), close); }}>
                <p>A cancelled number stays in the list and is never used again.</p>
                <Label text="Why is it cancelled?"><input autoFocus required maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} className={input} /></Label>
                {error && <Message bad text={error} />}
                <div className="flex gap-2.5"><button disabled={busy} className={danger}>Cancel this number</button><button type="button" onClick={() => { setReason(null); setError(""); }} className={plain}>Back</button></div>
              </form>
            ) : canEdit ? (
              <form className="mt-4 space-y-4" onSubmit={(e) => { e.preventDefault(); run(() => editReference(open.id, open), close); }}>
                <Label text="What is it for?"><input required maxLength={200} value={open.title} onChange={(e) => setOpen({ ...open, title: e.target.value })} className={input} /></Label>
                <Label text="Sent to"><input maxLength={160} value={open.recipient} onChange={(e) => setOpen({ ...open, recipient: e.target.value })} className={input} /></Label>
                <Label text="Note"><textarea rows={3} maxLength={500} value={open.note} onChange={(e) => setOpen({ ...open, note: e.target.value })} className={input} /></Label>
                {error && <Message bad text={error} />}
                <div className="flex flex-wrap gap-2.5"><button disabled={busy} className={gold}>{busy ? "Saving…" : "Save"}</button><Copy text={open.number} label="Copy number" />{canCancel && <button type="button" onClick={() => setReason("")} className={danger}>Cancel number</button>}</div>
              </form>
            ) : (
              <div className="mt-4 space-y-3"><p className="[overflow-wrap:anywhere]">{open.title}</p>{open.recipient && <p className="text-soft">For {open.recipient}</p>}{open.note && <p className="text-soft [overflow-wrap:anywhere]">{open.note}</p>}<Copy text={open.number} label="Copy number" /></div>
            )}
          </Dialog>
        );
      })()}
    </div>
  );
}
