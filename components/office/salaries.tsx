"use client";

import { useState } from "react";
import { dropAdvance, dropSalary, giveAdvance, setSalary } from "@/app/office/actions";
import { box, Dialog, gold, input, Message, plain } from "@/components/admin/ui";
import type { Employee, PayDetails } from "@/lib/office/payroll";
import { day, Label, money, monthName, plainMoney, Tick, useSend } from "./form";

export default function Salaries({ list, month, today, level, me, admin }: { list: Employee[]; month: string; today: string; level: number; me: number; admin: boolean }) {
  const [openId, setOpenId] = useState<number | null>(null);
  const [form, setForm] = useState<{ since: string; basic: string; allowances: { name: string; amount: string }[]; ssf: boolean; tax: string; percent: string; details: PayDetails } | null>(null);
  const [advance, setAdvance] = useState<{ day: string; amount: string; monthly: string; note: string } | null>(null);
  const { busy, error, setError, send } = useSend();
  const open = list.find((e) => e.id === openId);
  const show = (e: Employee) => {
    const s = e.salaries[0];
    setError("");
    setAdvance(null);
    setOpenId(e.id);
    setForm({ since: s?.since ?? month, basic: s ? plainMoney(s.basic) : "", allowances: s?.allowances.map((a) => ({ name: a.name, amount: plainMoney(a.amount) })) ?? [], ssf: s?.ssf ?? false, tax: !s || s.tax === "auto" ? "auto" : s.tax === "none" ? "none" : "percent", percent: s && s.tax !== "auto" && s.tax !== "none" ? s.tax : "15", details: { ...e.details } });
  };
  const detail = (key: keyof PayDetails, label: string, place?: string) => <Label text={label}><input value={form!.details[key]} placeholder={place} onChange={(e) => setForm({ ...form!, details: { ...form!.details, [key]: e.target.value } })} className={input} /></Label>;
  const row = (i: number, change: Partial<{ name: string; amount: string }>) => setForm({ ...form!, allowances: form!.allowances.map((a, n) => (n === i ? { ...a, ...change } : a)) });
  const canEdit = level >= 2 && open && (open.id !== me || admin);
  const total = (e: Employee) => { const s = e.salaries.find((x) => x.since <= month) ?? e.salaries[0]; return s ? s.basic + s.allowances.reduce((t, a) => t + a.amount, 0) : null; };
  return (
    <>
      <ul className={`${box} divide-y divide-ink/10 overflow-hidden`}>
        {list.map((e) => { const sum = total(e), left = e.advances.reduce((t, a) => t + a.left, 0); return (
          <li key={e.id}><button type="button" onClick={() => show(e)} className="group flex w-full flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-3.5 text-left"><span><span className="block font-medium group-hover:text-label">{e.name}</span><span className="text-[13px] text-soft">{[e.details.number, e.position || e.department].filter(Boolean).join(" · ") || "No position yet"}</span></span><span className="text-right">{sum === null ? <span className="text-[14px] text-soft">No salary yet</span> : <span className="tabular-nums">Rs {money(sum)}</span>}{left > 0 && <span className="block text-[13px] text-soft">Rs {money(left)} advance open</span>}</span></button></li>
        ); })}
      </ul>
      {open && form && (
        <Dialog title={open.name} onClose={() => { setOpenId(null); setForm(null); setError(""); }}>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); send(() => setSalary(open.id, { ...form, tax: form.tax === "percent" ? form.percent : form.tax }), () => setOpenId(null)); }}>
            <fieldset disabled={!canEdit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Label text="Basic salary a month"><input required inputMode="decimal" value={form.basic} onChange={(e) => setForm({ ...form, basic: e.target.value })} placeholder="30,000" className={input} /></Label>
                <Label text="From month"><input required type="month" value={form.since} onChange={(e) => setForm({ ...form, since: e.target.value })} className={input} /></Label>
              </div>
              {open.salaries.length > 0 && <p className="text-[13px] text-soft">For a raise, change the amount and choose the month it starts. Older months keep the old salary.</p>}
              <div><p className="mb-1.5 text-[14px] font-medium">Allowances a month</p>
                <div className="space-y-2">{form.allowances.map((a, i) => <div key={i} className="flex gap-2"><input value={a.name} onChange={(e) => row(i, { name: e.target.value })} aria-label="Name of the allowance" placeholder="Transport" className={input} /><input inputMode="decimal" value={a.amount} onChange={(e) => row(i, { amount: e.target.value })} aria-label="Amount" placeholder="3,000" className={`${input} !w-[120px]`} /><button type="button" onClick={() => setForm({ ...form, allowances: form.allowances.filter((_, n) => n !== i) })} aria-label={`Remove ${a.name || "allowance"}`} className="px-2 text-[20px] text-soft hover:text-red-500">×</button></div>)}</div>
                {canEdit && <button type="button" onClick={() => setForm({ ...form, allowances: [...form.allowances, { name: "", amount: "" }] })} className={`${plain} mt-2`}>Add an allowance</button>}
              </div>
              <Tick text="Pays into SSF" checked={form.ssf} onChange={(ssf) => setForm({ ...form, ssf })} />
              <div className="grid gap-4 sm:grid-cols-2"><Label text="Income tax"><select value={form.tax} onChange={(e) => setForm({ ...form, tax: e.target.value })} className={input}><option value="auto">Worked out from the tax table</option><option value="percent">A fixed percent</option><option value="none">No tax</option></select></Label>{form.tax === "percent" && <Label text="Percent"><input required inputMode="decimal" value={form.percent} onChange={(e) => setForm({ ...form, percent: e.target.value })} className={input} /></Label>}</div>
              <div className="grid gap-4 border-t border-ink/10 pt-4 sm:grid-cols-2">{detail("number", "Employee number", "Made automatically")}{detail("pan", "PAN")}{detail("ssf", "SSF number")}{detail("bank", "Bank")}{detail("account", "Account number")}</div>
            </fieldset>
            {error && !advance && <Message bad text={error} />}
            {canEdit && <button disabled={busy} className={gold}>{busy ? "Saving…" : "Save salary"}</button>}
          </form>
          {open.salaries.length > 1 && <div className="mt-6 border-t border-ink/10 pt-5"><h3 className="mb-1.5 font-medium">Salary over time</h3><ul className="text-[14px]">{open.salaries.map((s) => <li key={s.since} className="flex items-center justify-between gap-4 py-1"><span className="text-soft">From {monthName(s.since)}</span><span className="tabular-nums">Rs {money(s.basic + s.allowances.reduce((t, a) => t + a.amount, 0))}{canEdit && <button type="button" onClick={() => confirm(`Remove the salary from ${monthName(s.since)}? Approved months do not change.`) && send(() => dropSalary(open.id, s.since), () => setOpenId(null))} className="ml-4 text-soft hover:text-red-500">Remove</button>}</span></li>)}</ul></div>}
          {(open.salaries.length > 0 || open.advances.length > 0) && (
            <div className="mt-6 border-t border-ink/10 pt-5">
              <h3 className="font-medium">Salary advance</h3>
              {open.advances.length ? <ul className="mb-3 mt-1 text-[14px]">{open.advances.map((a) => <li key={a.id} className="flex items-center justify-between gap-4 py-1.5"><span>Rs {money(a.amount)}<span className="block text-[13px] text-soft">{day(a.day)}{a.note && ` · ${a.note}`} · Rs {money(a.monthly)} back each month</span></span><span className="shrink-0 text-right text-[13px] text-soft">{a.left ? `Rs ${money(a.left)} open` : "Paid back"}{canEdit && a.left === a.amount && <button type="button" onClick={() => confirm("Remove this advance?") && send(() => dropAdvance(a.id))} className="ml-3 hover:text-red-500">Remove</button>}</span></li>)}</ul> : <p className="mb-3 mt-1 text-[14px] text-soft">None. An advance is taken off the next salaries by itself.</p>}
              {canEdit && (advance ? (
                <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); send(() => giveAdvance(open.id, advance), () => setAdvance(null)); }}>
                  <div className="grid grid-cols-2 gap-4"><Label text="Amount"><input required inputMode="decimal" value={advance.amount} onChange={(e) => setAdvance({ ...advance, amount: e.target.value })} className={input} /></Label><Label text="Back each month"><input inputMode="decimal" value={advance.monthly} onChange={(e) => setAdvance({ ...advance, monthly: e.target.value })} placeholder="All at once" className={input} /></Label><Label text="Given on"><input required type="date" value={advance.day} onChange={(e) => setAdvance({ ...advance, day: e.target.value })} className={input} /></Label><Label text="Note"><input maxLength={160} value={advance.note} onChange={(e) => setAdvance({ ...advance, note: e.target.value })} className={input} /></Label></div>
                  {error && <Message bad text={error} />}
                  <div className="flex gap-2.5"><button disabled={busy} className={gold}>Save advance</button><button type="button" onClick={() => { setAdvance(null); setError(""); }} className={plain}>Back</button></div>
                </form>
              ) : <button type="button" onClick={() => { setError(""); setAdvance({ day: today, amount: "", monthly: "", note: "" }); }} className={plain}>Add an advance</button>)}
            </div>
          )}
        </Dialog>
      )}
    </>
  );
}
