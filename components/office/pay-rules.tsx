"use client";

import { useState } from "react";
import { setPayRules } from "@/app/office/actions";
import { box, gold, input, Message, plain } from "@/components/admin/ui";
import type { PayRules } from "@/lib/office/settings";
import { Label, useSend } from "./form";

export default function PayRulesForm({ first }: { first: PayRules }) {
  const text = (n: number | null) => (n === null ? "" : String(n));
  const [form, setForm] = useState({ ...first, slabs: first.slabs.map((s) => ({ upTo: text(s.upTo), rate: text(s.rate) })), ssfStaff: text(first.ssfStaff), ssfCompany: text(first.ssfCompany), ssfMost: text(first.ssfMost), overtime: text(first.overtime) });
  const [saved, setSaved] = useState(false);
  const { busy, error, send } = useSend();
  const set = (change: Partial<typeof form>) => { setForm({ ...form, ...change }); setSaved(false); };
  const slab = (i: number, change: Partial<{ upTo: string; rate: string }>) => set({ slabs: form.slabs.map((s, n) => (n === i ? { ...s, ...change } : s)) });
  const field = (key: "ssfStaff" | "ssfCompany" | "ssfMost" | "overtime" | "year" | "signer", label: string, help?: string) => <Label text={label} help={help}><input value={form[key]} onChange={(e) => set({ [key]: e.target.value })} className={input} /></Label>;
  const title = "text-[18px] font-semibold";
  // Limits are typed as plain numbers; the server checks everything
  const send1 = () => send(() => setPayRules({ ...form, slabs: form.slabs.map((s) => ({ upTo: Number(s.upTo.replace(/,/g, "")), rate: s.rate as unknown as number })), ssfMost: form.ssfMost.replace(/,/g, "") } as unknown as PayRules), () => setSaved(true));
  return (
    <form onSubmit={(e) => { e.preventDefault(); send1(); }} className={`${box} max-w-[760px] space-y-8 p-5 md:p-7`}>
      <section><h2 className={title}>Paying</h2><div className="mt-4 grid gap-4 sm:grid-cols-2"><Label text="Pay day"><select value={form.payday} onChange={(e) => set({ payday: Number(e.target.value) })} className={input}><option value={0}>Last working day of the month</option>{Array.from({ length: 28 }, (_, i) => <option key={i} value={i + 1}>Day {i + 1} of the next month</option>)}</select></Label>{field("signer", "Payslips are signed by", "Name and role, for example the director.")}{field("overtime", "Overtime pays", "1.5 means one and a half times the normal hour.")}</div></section>
      <section><h2 className={title}>Income tax</h2><p className="mt-1 text-[14px] text-soft">The table changes when the government gives a new budget, usually from mid-July. Ask your accountant and change it here.</p>
        <div className="mt-4 max-w-[200px]">{field("year", "Tax year")}</div>
        <div className="mt-4 space-y-2">{form.slabs.map((s, i) => { const last = i === form.slabs.length - 1; return <div key={i} className="flex items-center gap-3 text-[14px]"><span className="w-[92px] shrink-0 text-soft">{last ? "Above that" : "Up to Rs"}</span>{last ? <span className="flex-1" /> : <input inputMode="numeric" aria-label={`Income limit ${i + 1}`} value={s.upTo} onChange={(e) => slab(i, { upTo: e.target.value })} className={`${input} min-w-0 flex-1`} />}<input inputMode="decimal" aria-label={`Percent ${i + 1}`} value={s.rate} onChange={(e) => slab(i, { rate: e.target.value })} className={`${input} !w-[76px]`} /><span>%</span><button type="button" disabled={last} onClick={() => set({ slabs: form.slabs.filter((_, n) => n !== i) })} aria-label={`Remove line ${i + 1}`} className="px-1 text-[20px] text-soft hover:text-red-500 disabled:opacity-0">×</button></div>; })}</div>
        <button type="button" onClick={() => set({ slabs: [...form.slabs.slice(0, -1), { upTo: "", rate: "" }, form.slabs.at(-1)!] })} className={`${plain} mt-3`}>Add a line</button>
        <p className="mt-3 text-[13px] text-soft">Income is for a whole year. People in SSF do not pay the first line.</p>
      </section>
      <section><h2 className={title}>SSF</h2><p className="mt-1 text-[14px] text-soft">Percent of the basic salary.</p><div className="mt-4 grid gap-4 sm:grid-cols-3">{field("ssfStaff", "From the employee, %")}{field("ssfCompany", "From the company, %")}{field("ssfMost", "Most without tax, Rs a year")}</div></section>
      <div className="flex flex-wrap items-center gap-4"><button disabled={busy} className={gold}>{busy ? "Saving…" : "Save"}</button>{error ? <Message bad text={error} /> : saved && <Message text="Saved. Approved months do not change." />}</div>
    </form>
  );
}
