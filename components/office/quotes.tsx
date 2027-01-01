"use client";

import { Empty } from "./amber-says";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { newQuote, setQuoteAnswer, stopQuote } from "@/app/office/actions";
import { box, danger, Dialog, gold, input, Message, pageTitle, plain } from "@/components/admin/ui";
import type { Quote } from "@/lib/office/quotes";
import type { SignedBy } from "@/lib/office/sign";
import DatePick, { DateLook, keepLook, lastLook } from "./date-pick";
import type { DateStyle } from "@/lib/nepali";
import Currency from "./currency";
import { SignLine, SignTick } from "./sign";
import type { ClientOption } from "@/lib/office/work";
import { cash, day, Label, useSend } from "./form";
import Lines, { emptyLine, type Off } from "./lines";

const later = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
const stateOf = (q: Quote, today: string) => (q.cancelled !== null ? "Cancelled" : q.invoice ? "Invoiced" : q.answer === "accepted" ? "Accepted" : q.answer === "declined" ? "Not accepted" : q.until && q.until < today ? "Too old" : "Waiting");

export default function Quotes({ list, clients, today, level, me, signs, signature }: { list: Quote[]; clients: ClientOption[]; today: string; level: number; me: number; signs: Record<number, SignedBy>; signature: boolean }) {
  const router = useRouter();
  const first = { client: clients[0]?.id ?? 0, date: today, until: later(today, 30), off: { discount: "", discountAs: "amount" } as Off, currency: clients[0]?.currency ?? "NPR", rate: "", notes: "Work starts after the first payment.\nIncludes two rounds of changes." };
  const [adding, setAdding] = useState(false);
  const [sign, setSign] = useState(false);
  const [style, setStyle] = useState<DateStyle>("en");
  useEffect(() => setStyle(lastLook("quote")), []);
  const [v, setV] = useState(first);
  const [rows, setRows] = useState([emptyLine]);
  const [plan, setPlan] = useState([{ share: "50", when: "to start" }, { share: "30", when: "when the design is approved" }, { share: "20", when: "before launch" }]);
  const [open, setOpen] = useState<Quote | null>(null);
  const [reason, setReason] = useState("");
  const { busy, error, setError, send } = useSend();
  const shown = open && (list.find((q) => q.id === open.id) ?? open);
  const mayChange = shown && shown.cancelled === null && (level >= 2 || shown.byId === me);
  return (
    <div className="mx-auto max-w-[1100px]">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div><h1 className={pageTitle}>Quotations</h1><p className="mt-1.5 max-w-[560px] text-soft">Offers to clients. When one is accepted, make the invoice from it with one press.</p></div>
        {clients.length > 0 && <button type="button" onClick={() => { setError(""); setAdding(!adding); }} className={gold}>{adding ? "Close" : "New quotation"}</button>}
      </div>
      {!clients.length && <p className={`${box} mb-5 px-5 py-4 text-[14px]`}>No clients yet. Add one under Clients first.</p>}
      {adding && (
        <form onSubmit={(e) => { e.preventDefault(); send(() => newQuote({ ...v, ...v.off, lines: rows, plan, sign, style }), () => { keepLook("quote", style); setAdding(false); setV(first); setRows([emptyLine]); }); }} className={`${box} mb-8 grid gap-5 p-5 md:grid-cols-2 md:p-7`}>
          <Label text="Client"><select value={v.client} onChange={(e) => setV({ ...v, client: Number(e.target.value), currency: clients.find((c) => c.id === Number(e.target.value))?.currency ?? "NPR", rate: "" })} className={input}>{clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Label>
          <div className="grid grid-cols-2 gap-4"><DatePick label="Date" value={v.date} onChange={(date) => setV({ ...v, date })} /><DatePick label="Valid until" optional value={v.until} onChange={(until) => setV({ ...v, until })} /></div>
          <DateLook value={style} onChange={setStyle} day={v.date} />
          <Currency key={v.client} currency={v.currency} setCurrency={(currency) => setV((x) => ({ ...x, currency }))} rate={v.rate} setRate={(rate) => setV((x) => ({ ...x, rate }))} date={v.date} />
          <Lines rows={rows} setRows={setRows} off={v.off} setOff={(off) => setV({ ...v, off })} currency={v.currency} />
          <fieldset><legend className="mb-1.5 text-[14px] font-medium">When is it paid? (optional)</legend><div className="space-y-2">{plan.map((p, i) => <div key={i} className="flex gap-2"><input inputMode="decimal" aria-label={`Payment ${i + 1} in percent`} placeholder="%" value={p.share} onChange={(e) => setPlan(plan.map((x, n) => (n === i ? { ...x, share: e.target.value } : x)))} className={`${input} !w-[76px]`} /><input aria-label={`Payment ${i + 1} when`} placeholder="to start" value={p.when} onChange={(e) => setPlan(plan.map((x, n) => (n === i ? { ...x, when: e.target.value } : x)))} className={input} /></div>)}</div><button type="button" disabled={plan.length > 5} onClick={() => setPlan([...plan, { share: "", when: "" }])} className="mt-2 text-[14px] text-label underline underline-offset-4">Add a payment</button></fieldset>
          <Label text="Good to know (optional)" help="One line each. Whether VAT is charged is added by itself."><textarea rows={5} value={v.notes} onChange={(e) => setV({ ...v, notes: e.target.value })} className={input} /></Label>
          <div className="md:col-span-2"><SignTick ready={signature} checked={sign} onChange={setSign} /></div>
          {error && <div className="md:col-span-2"><Message bad text={error} /></div>}
          <div className="md:col-span-2"><button disabled={busy} className={gold}>{busy ? "Making…" : "Make quotation"}</button></div>
        </form>
      )}
      {list.length ? <ul className={`${box} divide-y divide-ink/10 overflow-hidden`}>{list.map((q) => <li key={q.id}><button type="button" onClick={() => { setError(""); setReason(""); setOpen(q); }} className="grid w-full gap-x-6 gap-y-1 px-5 py-3.5 text-left hover:text-label md:grid-cols-[230px_minmax(0,1fr)_150px_120px] md:items-center"><span className={`font-medium tabular-nums ${q.cancelled !== null ? "text-soft line-through" : ""}`}>{q.number}</span><span className="min-w-0"><span className="block [overflow-wrap:anywhere]">{q.client}</span><span className="block text-[13px] text-soft">{day(q.date)}</span></span><span className="text-[14px] tabular-nums md:text-right">{cash(q.total, q.currency)}</span><span className="text-[13px] text-soft md:text-right">{stateOf(q, today)}</span></button></li>)}</ul> : !adding && <Empty title="No quotations yet" action={clients.length > 0 && "New quotation"} onAction={() => { setError(""); setAdding(true); }} />}
      {shown && (
        <Dialog title={shown.number} onClose={() => setOpen(null)}>
          <div className="space-y-5">
            <p className="text-soft">{shown.client} · {day(shown.date)}{shown.until && ` · valid until ${day(shown.until)}`}<span className="block text-[20px] font-medium text-ink">{cash(shown.total, shown.currency)}</span></p>
            <SignLine id={shown.id} signed={signs[shown.id]} ready={signature} open={shown.cancelled === null} />
            <div className="flex flex-wrap gap-2.5"><a href={`/office/pdf/quotation?id=${shown.id}`} className={gold}>PDF</a>{shown.invoice ? <Link href={`/office/invoices/${shown.invoice}`} className={plain}>Open the invoice</Link> : shown.cancelled === null && <button type="button" onClick={() => router.push(`/office/invoices?quote=${shown.id}`)} className={plain}>Make invoice from it</button>}</div>
            {shown.cancelled !== null && <p className="text-[14px] text-soft">Cancelled: {shown.cancelled}</p>}
            {error && <Message bad text={error} />}
            {mayChange && !shown.invoice && <>
              <Label text="What did the client say?"><select value={shown.answer} disabled={busy} onChange={(e) => send(() => setQuoteAnswer(shown.id, e.target.value))} className={input}><option value="">No answer yet</option><option value="accepted">Accepted</option><option value="declined">Not accepted</option></select></Label>
              <div className="flex gap-2.5 border-t border-ink/10 pt-4"><input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why is it cancelled?" aria-label="Reason" className={input} /><button type="button" disabled={busy || !reason.trim()} onClick={() => send(() => stopQuote(shown.id, reason), () => setOpen(null))} className={danger}>Cancel</button></div>
            </>}
          </div>
        </Dialog>
      )}
    </div>
  );
}
