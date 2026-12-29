"use client";

import Link from "next/link";
import { useState } from "react";
import { addFestivalBonus, approvePay, markPaid, reopenPay, setSlip } from "@/app/office/actions";
import { box, Dialog, gold, input, Message, plain } from "@/components/admin/ui";
import type { PayMonth, Row, SlipForm } from "@/lib/office/payroll";
import { day, Label, money, monthName, plainMoney, useSend } from "./form";

const states = { draft: ["Draft", "bg-soft"], approved: ["Approved, not paid yet", "bg-gold"], paid: ["Paid", "bg-emerald-500"] } as const;
export const PayState = ({ state }: { state: keyof typeof states }) => <span className="inline-flex items-center gap-2 whitespace-nowrap text-[13px] text-soft"><span className={`h-2 w-2 rounded-full ${states[state][1]}`} />{states[state][0]}</span>;

export default function Payroll({ pay, payday, level, me, admin, unfinished }: { pay: PayMonth; payday: string; level: number; me: number; admin: boolean; unfinished: boolean }) {
  const [open, setOpen] = useState<Row | null>(null);
  const [form, setForm] = useState<SlipForm | null>(null);
  const [paid, setPaid] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const { busy, error, setError, send } = useSend();
  const draft = pay.state === "draft";
  const ready = pay.rows.filter((r) => r.slip);
  const missing = pay.rows.filter((r) => !r.slip);
  const show = (r: Row) => {
    const i = r.input;
    setError("");
    setOpen(r);
    setForm({ bonus: plainMoney(i.bonus), overtime: i.overtime ? String(i.overtime) : "", earn: plainMoney(i.earn), earnNote: i.earnNote, cut: plainMoney(i.cut), cutNote: i.cutNote, unpaid: i.unpaid === null ? "" : String(i.unpaid), tax: i.tax === null ? "" : String(i.tax / 100), advance: i.advance === null ? "" : String(i.advance / 100) });
  };
  const close = () => { setOpen(null); setForm(null); setPaid(null); setAsking(false); setError(""); };
  const field = (key: keyof SlipForm, label: string, auto?: string, help?: string) => <Label text={label} help={help}><input inputMode={key.endsWith("Note") ? "text" : "decimal"} value={form![key]} placeholder={auto} onChange={(e) => setForm({ ...form!, [key]: e.target.value })} className={input} /></Label>;
  const canEdit = draft && level >= 2 && open && (open.id !== me || admin);
  const cell = "px-3 py-3 text-right tabular-nums";
  return (
    <>
      <div className={`${box} mb-5 p-5 md:p-7`}>
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div><PayState state={pay.state} /><p className="mt-1.5 text-[34px] font-light leading-tight text-label">Rs {money(pay.total.net)}</p><p className="text-[14px] text-soft">to pay {ready.length} {ready.length === 1 ? "person" : "people"}{pay.paidOn ? `, paid on ${day(pay.paidOn)}` : `. Pay day: ${day(payday)}`}</p></div>
          <div className="flex flex-wrap gap-2.5">
            {ready.length > 0 && <a href={`/office/payroll.csv?m=${pay.month}`} download className={plain}>Excel file</a>}
            {draft && level >= 2 && ready.length > 0 && <button type="button" disabled={busy} onClick={() => confirm("Give everyone the festival bonus? It is one month's basic salary, or less for people who joined this year. It replaces bonuses you already filled in.") && send(() => addFestivalBonus(pay.month))} className={plain}>Festival bonus</button>}
            {draft && level >= 3 && ready.length > 0 && <button type="button" onClick={() => setAsking(true)} className={gold}>Approve</button>}
            {!draft && level >= 3 && (pay.state !== "paid" || admin) && <button type="button" disabled={busy} onClick={() => confirm(pay.state === "paid" ? "Open this paid month again? Payslips are hidden until you mark it as paid again." : "Open this month again to change it?") && send(() => reopenPay(pay.month))} className={plain}>Open again</button>}
            {pay.state === "approved" && level >= 3 && <button type="button" onClick={() => setPaid(payday)} className={gold}>Mark as paid</button>}
          </div>
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-ink/10 pt-5 text-[14px] sm:grid-cols-4">{([["Cost for the company", pay.total.cost], ["Tax to deposit", pay.total.tax], ["SSF to deposit", pay.total.ssf], ["Taken off for unpaid days", pay.total.unpaid]] as const).map(([k, v]) => <div key={k}><dt className="text-[13px] text-soft">{k}</dt><dd className="tabular-nums">Rs {money(v)}</dd></div>)}</dl>
        {error && !open && !asking && paid === null && <div className="mt-4"><Message bad text={error} /></div>}
      </div>
      {draft && unfinished && <p className="mb-5 text-[14px] text-soft">This month is not over. Unpaid days are counted until yesterday.</p>}
      {ready.length > 0 && (
        <div className={`${box} overflow-x-auto`}>
          <table className="w-full min-w-[640px] text-[14.5px]">
            <thead><tr className="border-b border-ink/10 text-[13px] text-soft"><th className="px-5 py-3 text-left font-medium">Name</th>{["Earned", "Unpaid", "SSF", "Tax", "Other", "To pay"].map((h) => <th key={h} className={`${cell} font-medium last:pr-5`}>{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-ink/10">{ready.map((r) => { const s = r.slip!; const unpaid = s.deductions[3].amount; return (
              <tr key={r.id}><td className="px-5 py-3"><button type="button" onClick={() => show(r)} className="text-left font-medium hover:text-label">{r.name}<span className="block text-[13px] font-normal text-soft">{r.position || s.department || "No position"}</span></button></td><td className={cell}>{money(s.earned)}</td><td className={cell}>{money(unpaid)}</td><td className={cell}>{money(s.ssf)}</td><td className={cell}>{money(s.tax)}</td><td className={cell}>{money(s.taken - unpaid - s.ssf - s.tax)}</td><td className={`${cell} pr-5 font-semibold ${s.net < 0 ? "text-red-500" : ""}`}>{money(s.net)}</td></tr>
            ); })}</tbody>
          </table>
        </div>
      )}
      {!ready.length && <p className={`${box} px-5 py-10 text-center text-soft`}>Nobody has a salary for this month. Add salaries first.</p>}
      {missing.length > 0 && <p className="mt-4 text-[14px] text-soft">No salary yet: {missing.map((r) => r.name).join(", ")}.{level >= 2 && <> <Link href="/office/payroll/salaries" className="text-label underline underline-offset-4">Add salaries</Link></>}</p>}

      {open?.slip && form && (
        <Dialog title={open.name} onClose={close}>
          {canEdit ? (
            <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); send(() => setSlip(pay.month, open.id, form), close); }}>
              <div className="grid grid-cols-2 gap-4">{field("bonus", "Bonus")}{field("overtime", "Overtime hours")}{field("earn", "Other pay")}{field("earnNote", "What for", "Travel cost")}{field("cut", "Other deduction")}{field("cutNote", "What for", "Lost ID card")}</div>
              <div className="border-t border-ink/10 pt-4"><p className="mb-3 text-[13px] text-soft">The office works these out. Fill one in only to change it.</p><div className="grid grid-cols-3 gap-4">{field("unpaid", "Unpaid days", String(open.auto.unpaid))}{field("tax", "Tax", money(open.auto.tax))}{field("advance", "Advance back", money(open.auto.advance))}</div></div>
              {error && <Message bad text={error} />}
              <button disabled={busy} className={gold}>{busy ? "Saving…" : "Save"}</button>
            </form>
          ) : null}
          <div className={canEdit ? "mt-6 border-t border-ink/10 pt-5" : ""}>
            {[open.slip.earnings, open.slip.deductions].map((list, i) => <ul key={i} className="mb-3 text-[14px]">{list.filter((x) => x.amount).map((x) => <li key={x.name} className="flex justify-between gap-4 py-1"><span>{x.name}</span><span className="tabular-nums">{i ? "−" : ""}{money(x.amount)}</span></li>)}</ul>)}
            <p className="flex justify-between border-t border-ink/10 pt-3 font-semibold"><span>To pay</span><span className="tabular-nums">Rs {money(open.slip.net)}</span></p>
            <p className="mt-2 text-[13px] text-soft">{open.slip.days.worked} days worked of {open.slip.days.working}, {open.slip.days.paidLeave} on paid leave.</p>
            {!draft && <a href={`/office/pdf/payslip?id=${open.id}&m=${pay.month}`} target="_blank" className={`${plain} mt-4`}>Open payslip</a>}
          </div>
        </Dialog>
      )}
      {asking && (
        <Dialog title={`Approve ${monthName(pay.month)}?`} onClose={close}>
          <p>You approve <b className="font-semibold">Rs {money(pay.total.net)}</b> for {ready.length} {ready.length === 1 ? "person" : "people"}. After this the numbers are locked.</p>
          {unfinished && <p className="mt-3 text-label">This month is not over yet. Leave and absences after today will not be in it.</p>}
          {missing.length > 0 && <p className="mt-3 text-label">Not included, because they have no salary: {missing.map((r) => r.name).join(", ")}.</p>}
          {error && <div className="mt-3"><Message bad text={error} /></div>}
          <div className="mt-5 flex gap-2.5"><button type="button" disabled={busy} onClick={() => send(() => approvePay(pay.month, pay.total.net), close)} className={gold}>Approve</button><button type="button" onClick={close} className={plain}>Back</button></div>
        </Dialog>
      )}
      {paid !== null && (
        <Dialog title="Mark as paid" onClose={close}>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); send(() => markPaid(pay.month, paid), close); }}>
            <p>Do this after you sent the money from your bank. Everyone can then see their own payslip and gets an email, without amounts.</p>
            <Label text="Paid on"><input required type="date" value={paid} onChange={(e) => setPaid(e.target.value)} className={input} /></Label>
            {error && <Message bad text={error} />}
            <button disabled={busy} className={gold}>{busy ? "Please wait…" : "Mark as paid"}</button>
          </form>
        </Dialog>
      )}
    </>
  );
}
