"use client";

import { useEffect, useState } from "react";
import { answerLeave, countLeave, requestLeave, undoLeave } from "@/app/office/actions";
import { box, call, danger, Dialog, gold, input, Message, pageTitle, plain } from "@/components/admin/ui";
import type { Balance, Leave } from "@/lib/office/team";
import { amount, Label, span, Tick, useSend } from "./form";

const states: Record<string, [string, string]> = { waiting: ["Waiting", "bg-gold"], approved: ["Approved", "bg-emerald-500"], refused: ["Not approved", "bg-red-500"], "taken back": ["Taken back", "bg-soft"] };
const StateOf = ({ state }: { state: string }) => <span className="inline-flex items-center gap-2 whitespace-nowrap text-[13px] text-soft"><span className={`h-2 w-2 rounded-full ${states[state][1]}`} />{states[state][0]}</span>;

export default function LeavePage({ years, mine, others, approver, today }: { years: { year: number; balances: Balance[] }[]; mine: Leave[]; others: Leave[]; approver: boolean; today: string }) {
  const balances = years[0].balances;
  const empty = { kind: balances[0]?.id ?? 0, first: today, last: today, half: false, reason: "" };
  const [form, setForm] = useState<typeof empty | null>(null);
  const [days, setDays] = useState<{ n?: number; left?: number | null; error?: string }>({});
  const [open, setOpen] = useState<Leave | null>(null);
  const [answer, setAnswer] = useState("");
  const [shown, setShown] = useState(20);
  const { busy, error, setError, send } = useSend();
  const close = () => { setForm(null); setOpen(null); setAnswer(""); setError(""); };

  const { kind = 0, first = "", last = "", half = false } = form ?? {};
  useEffect(() => {
    setDays({});
    if (!first || !last) return;
    let current = true;
    call(() => countLeave({ kind, first, last, half, reason: "" })).then((r) => current && setDays(r.ok ? { n: r.value.days, left: r.value.left } : { error: r.error }));
    return () => { current = false; };
  }, [kind, first, last, half]);

  const waiting = others.filter((l) => l.state === "waiting");
  const answered = others.filter((l) => l.state !== "waiting");
  const row = (l: Leave, named: boolean) => (
    <li key={l.id}><button type="button" onClick={() => { setOpen(l); setError(""); }} className="group flex w-full flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-3.5 text-left"><span className="min-w-0"><span className="block font-medium group-hover:text-label">{named ? l.name : l.kind}</span><span className="text-[13.5px] text-soft">{named && `${l.kind} · `}{span(l.first, l.last)} · {l.half ? "half day" : amount(l.days)}</span></span><StateOf state={l.state} /></button></li>
  );
  const list = (items: Leave[], named: boolean) => <ul className={`${box} divide-y divide-ink/10 overflow-hidden`}>{items.map((l) => row(l, named))}</ul>;
  const heading = "mb-3 mt-10 text-[18px] font-semibold";
  return (
    <div className="mx-auto max-w-[1000px]">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div><h1 className={pageTitle}>Leave</h1><p className="mt-1.5 text-soft">Ask for days off or to work from home. An admin, HR or your department head answers.</p></div>
        <div className="flex flex-wrap gap-2.5"><a href="/office/pdf/leave" className={plain}>{approver ? "Mine as PDF" : "PDF"}</a>{approver && <a href="/office/pdf/leave?show=team" className={plain}>Everyone as PDF</a>}{balances.length > 0 && <button type="button" onClick={() => { setError(""); setForm(empty); }} className={gold}>Ask for leave</button>}</div>
      </div>
      {waiting.length > 0 && <><h2 className={heading}>Waiting for an answer</h2>{list(waiting, true)}</>}
      {years.map((y) => <div key={y.year}><h2 className={heading}>My days in {y.year}</h2>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-5">
        {y.balances.map((b) => <li key={b.id} className={`${box} px-5 py-4`}><span className="block text-[28px] font-light leading-tight text-label">{b.days === null ? b.used : Math.max(0, b.days - b.used - b.waiting)}</span><span className="block text-[14px]">{b.name}</span><span className="text-[13px] text-soft">{b.days === null ? "used, no limit" : `left of ${b.days}`}{b.waiting > 0 && ` · ${b.waiting} waiting`}</span></li>)}
      </ul></div>)}
      <h2 className={heading}>My requests</h2>
      {mine.length ? list(mine, false) : <p className={`${box} px-5 py-10 text-center text-soft`}>You have not asked for leave yet.</p>}
      {approver && answered.length > 0 && <><h2 className={heading}>Everyone</h2>{list(answered.slice(0, shown), true)}{answered.length > shown && <button type="button" onClick={() => setShown(shown + 50)} className={`${plain} mt-4`}>Show more</button>}</>}

      {form && (
        <Dialog title="Ask for leave" onClose={close}>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); send(() => requestLeave(form), close); }}>
            <Label text="Kind"><select value={form.kind} onChange={(e) => setForm({ ...form, kind: Number(e.target.value) })} className={input}>{balances.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></Label>
            <div className="grid gap-4 sm:grid-cols-2">
              <Label text={form.half ? "Day" : "First day"}><input required type="date" value={form.first} onChange={(e) => setForm({ ...form, first: e.target.value, last: !form.last || form.last < e.target.value ? e.target.value : form.last })} className={input} /></Label>
              {!form.half && <Label text="Last day"><input required type="date" min={form.first} value={form.last} onChange={(e) => setForm({ ...form, last: e.target.value })} className={input} /></Label>}
            </div>
            <Tick text="Only half a day" checked={form.half} onChange={(on) => setForm({ ...form, half: on, last: form.first })} />
            <Label text="Reason" help="Only you and the people who can approve it see this."><textarea required rows={2} maxLength={500} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className={input} /></Label>
            <p className="min-h-[22px] text-[14px] text-soft" aria-live="polite">{days.error ?? (days.n !== undefined ? <>This is <b className="font-semibold text-ink">{amount(days.n)}</b>. Days off and holidays are not counted.{typeof days.left === "number" && ` You have ${days.left} left in ${first.slice(0, 4)}.`}</> : "")}</p>
            {error && <Message bad text={error} />}
            <button disabled={busy} className={gold}>{busy ? "Sending…" : "Send request"}</button>
          </form>
        </Dialog>
      )}
      {open && (
        <Dialog title={open.name} onClose={close}>
          <p className="font-medium">{open.kind}, {open.half ? "half day" : amount(open.days)}</p>
          <p className="text-soft">{span(open.first, open.last)}</p>
          <p className="mt-3 [overflow-wrap:anywhere]">{open.reason}</p>
          <p className="mt-3"><StateOf state={open.state} />{open.by && <span className="text-[13px] text-soft"> by {open.by}</span>}</p>
          {open.answer && <p className="mt-1 text-[14px] text-soft [overflow-wrap:anywhere]">“{open.answer}”</p>}
          {open.canDecide && open.state === "waiting" && <div className="mt-4"><Label text="Answer (needed when you do not approve)"><input maxLength={300} value={answer} onChange={(e) => setAnswer(e.target.value)} className={input} /></Label></div>}
          {error && <div className="mt-3"><Message bad text={error} /></div>}
          <div className="mt-4 flex flex-wrap gap-2.5">
            {open.canDecide && open.state === "waiting" && <><button type="button" disabled={busy} onClick={() => send(() => answerLeave(open.id, true, answer), close)} className={gold}>Approve</button><button type="button" disabled={busy} onClick={() => send(() => answerLeave(open.id, false, answer), close)} className={danger}>Do not approve</button></>}
            {open.canTakeBack && <button type="button" disabled={busy} onClick={() => confirm("Take this leave back? The days are free again.") && send(() => undoLeave(open.id), close)} className={plain}>Take back</button>}
          </div>
        </Dialog>
      )}
    </div>
  );
}
