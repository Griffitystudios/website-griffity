"use client";

import { Empty, Moment } from "./amber-says";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { addReceipt, dropPayment, dropBill, dropVendor, newBill, newInvoice, payBillRecord, saveVendorRecord, stopInvoice } from "@/app/office/actions";
import { plain, box, call, danger, Dialog, gold, input, Message, pageTitle } from "@/components/admin/ui";
import Currency from "./currency";
import type { ClientOption } from "@/lib/office/work";
import Lines, { emptyLine, type LineRow, type Off } from "./lines";
import DatePick, { DateLook, keepLook, lastLook } from "./date-pick";
import type { DateStyle } from "@/lib/nepali";
import Dues from "./dues";
import { SignLine, SignTick } from "./sign";
import type { SignedBy } from "@/lib/office/sign";
import { NotArrived } from "./hostinger";
import { Receive, ReceiptMail, SendInvoice } from "./send";
import type { SendOptions, Sent } from "@/lib/office/send";
import { cash, money } from "./time";
import { day } from "./references";
import type { Bill, Due, Invoice, Line, Payment, Vendor } from "@/lib/office/money";

const label = "block text-[14px] font-medium";
const hint = "mb-1.5 block";
const methods = ["Cash", "Bank transfer", "Cheque", "eSewa or Khalti", "Other"];
const today = () => new Date(Date.now() + 5.75 * 3600_000).toISOString().slice(0, 10);
const stateOf = (i: { cancelled: string | null; paid: number; total: number }) => (i.cancelled !== null ? "Cancelled" : i.paid >= i.total ? "Paid" : i.paid > 0 ? "Part paid" : "Unpaid");
const Field = ({ text, children, wide }: { text: string; children: React.ReactNode; wide?: boolean }) => <label className={`${label} ${wide ? "md:col-span-2" : ""}`}><span className={hint}>{text}</span>{children}</label>;
const Rs = (paisa: number) => `Rs ${money(paisa)}`;

/** One file for each year that has something in it */
export function YearPdf({ what, dates }: { what: string; dates: string[] }) {
  const years = [...new Set(dates.map((d) => d.slice(0, 4)))].sort().reverse();
  return <>{years.slice(0, 3).map((y) => <a key={y} href={`/office/pdf/${what}?year=${y}`} className={plain}>PDF {years.length > 1 && y}</a>)}</>;
}

// ----- Invoices -----

type From = { id: number; number: string; client: number; off: Off; currency: string; rows: LineRow[] };
export function InvoiceList({ from, invoices, open, clients, hasDepartment, level, signature }: { from: From | null; invoices: Invoice[]; open: Due[]; clients: ClientOption[]; hasDepartment: boolean; level: number; /** This person has added their own */ signature: boolean }) {
  const router = useRouter();
  const [adding, setAdding] = useState(Boolean(from));
  const [client, setClient] = useState(String(from?.client ?? clients[0]?.id ?? ""));
  const [off, setOff] = useState<Off>(from?.off ?? { discount: "", discountAs: "amount" });
  const [currency, setCurrency] = useState(from?.currency ?? clients[0]?.currency ?? "NPR");
  const [rate, setRate] = useState("");
  const [ticked, setDues] = useState<number[]>([]);
  const [sign, setSign] = useState(false);
  const [style, setStyle] = useState<DateStyle>("en");
  useEffect(() => setStyle(lastLook("invoice")), []);
  const older = open.filter((o) => o.clientId === Number(client) && o.currency === currency);
  const dues = older.filter((o) => ticked.includes(o.id));
  const [date, setDate] = useState(today());
  const [due, setDue] = useState("");
  const [rows, setRows] = useState<LineRow[]>(from?.rows ?? [emptyLine]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true); setError("");
    const r = await call(() => newInvoice({ client: Number(client), date, due, lines: rows, ...off, currency, rate, dues: dues.map((d) => d.id), quote: from?.id ?? null, sign, style }));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    keepLook("invoice", style);
    router.push(`/office/invoices/${r.value.id}`);
  };
  return (
    <div className="mx-auto max-w-[1100px]">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div><h1 className={pageTitle}>Invoices</h1><p className="mt-1.5 max-w-[560px] text-soft">Invoices to clients. Each one gets its reference number. VAT is added when it is on in Settings.</p></div>
        <div className="flex flex-wrap items-center gap-2.5">{invoices.length > 0 && <YearPdf what="invoices" dates={invoices.map((i) => i.date)} />}{clients.length > 0 && <button type="button" onClick={() => setAdding(!adding)} className={gold}>{adding ? "Close" : "New invoice"}</button>}</div>
      </div>
      {!hasDepartment && level < 2 && <p className={`${box} mb-5 px-5 py-4 text-[14px]`}>You are not in a department yet. Ask an admin to choose one for you under People.</p>}
      {(hasDepartment || level >= 2) && clients.length === 0 && <p className={`${box} mb-5 px-5 py-4 text-[14px]`}>No clients yet. Add one under Clients first.</p>}
      {adding && (
        <form onSubmit={submit} className={`${box} mb-8 grid gap-5 p-5 md:grid-cols-2 md:p-7`}>
          {from && <p className="text-[14px] text-soft md:col-span-2">Filled in from quotation {from.number}. Check it, then make the invoice.</p>}
          <Field text="Client"><select value={client} onChange={(e) => { setClient(e.target.value); if (!from) { setCurrency(clients.find((c) => c.id === Number(e.target.value))?.currency ?? "NPR"); setRate(""); } }} className={input}>{clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
          <div className="grid grid-cols-2 gap-4"><DatePick label="Invoice date" value={date} onChange={setDate} /><DatePick label="Due" optional value={due} onChange={setDue} /></div>
          <DateLook value={style} onChange={setStyle} day={date} />
          <Currency key={client} currency={currency} setCurrency={setCurrency} rate={rate} setRate={setRate} date={date} />
          <Lines rows={rows} setRows={setRows} off={off} setOff={setOff} currency={currency} past={dues.reduce((t, d) => t + d.balance, 0)}><Dues title="Past due from this client" about="Tick what you want to ask for again. It is shown under the total, not as a line, so it is never counted twice." open={older} chosen={ticked} setChosen={setDues} /></Lines>
          <div className="md:col-span-2"><SignTick ready={signature} checked={sign} onChange={setSign} /></div>
          {error && <div className="md:col-span-2"><Message text={error} bad /></div>}
          <div className="md:col-span-2"><button type="submit" disabled={busy} className={gold}>{busy ? "Making…" : "Make invoice"}</button></div>
        </form>
      )}
      {invoices.length ? (
        <ul className={`${box} divide-y divide-ink/10 overflow-hidden`}>
          {invoices.map((i) => (
            <li key={i.id}><Link href={`/office/invoices/${i.id}`} className="grid gap-x-6 gap-y-1 px-5 py-3.5 hover:text-label md:grid-cols-[230px_minmax(0,1fr)_170px_120px] md:items-center">
              <span className={`font-medium tabular-nums ${i.cancelled !== null ? "text-soft line-through" : ""}`}>{i.number}</span>
              <span className="min-w-0"><span className="block [overflow-wrap:anywhere]">{i.client}</span><span className="block text-[13px] text-soft">{i.department}</span></span>
              <span className="text-[14px] tabular-nums md:text-right">{cash(i.total, i.currency)}{i.cancelled === null && i.paid > 0 && i.paid < i.total && <span className="block text-[13px] text-soft">{cash(i.paid, i.currency)} paid<span className="block text-label">{cash(i.total - i.paid, i.currency)} left</span></span>}</span>
              <span className="text-[13px] text-soft md:text-right">{stateOf(i)}{i.cancelled === null && i.paid < i.total && <span className="block">{i.sent ? "Sent" : "Not sent yet"}</span>}</span>
            </Link></li>
          ))}
        </ul>
      ) : !adding && <Empty title="No invoices yet" action={clients.length > 0 && "New invoice"} onAction={() => setAdding(true)} />}
      {level < 1 && <p className="mt-4 text-soft">You can see invoices of your own department.</p>}
    </div>
  );
}

type ClientInfo = { contact: string; email: string; phone: string; tds: string };
type DetailProps = { invoice: Invoice; lines: Line[]; payments: Payment[]; level: number; client: ClientInfo; dues: Due[]; older: Due[]; bank: number | null; sent: Sent[]; options: SendOptions; signs: Record<number, SignedBy> };
/** After a payment the page starts fresh with the new numbers (`version`). The good news stays over it. */
export function InvoicePage({ version, ...props }: DetailProps & { version: string }) {
  const { invoice: i, payments } = props;
  const [paid, setPaid] = useState<{ amount: string; mailed: boolean } | null>(null);
  const newest = payments.filter((p) => p.receipt).sort((a, b) => b.id - a.id)[0];
  return (
    <>
      <InvoiceDetail key={version} {...props} onPaid={(amount, mailed) => setPaid({ amount, mailed })} />
      {paid && <Dialog title="Good news" onClose={() => setPaid(null)}><Moment plain pose="paid" title="Paid in full" text={`${i.client} paid ${paid.amount}. ${paid.mailed ? "The receipt is on its way to them." : "The receipt is ready."}`}>{newest && <a href={`/office/pdf/receipt?id=${newest.id}`} className={plain}>See the receipt</a>}<button type="button" onClick={() => setPaid(null)} className={gold}>Close</button></Moment></Dialog>}
    </>
  );
}
function InvoiceDetail({ invoice: i, lines, payments, level, client, dues, older, bank, sent, options, signs, onPaid }: DetailProps & { onPaid: (amount: string, mailed: boolean) => void }) {
  const router = useRouter();
  const balance = i.total - i.paid;
  const inOwn = (value: number) => cash(value, i.currency);
  const m = (value: number) => money(value, i.currency);
  const [window, setWindow] = useState<"email" | "whatsapp" | "receive" | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const open = i.cancelled === null && balance > 0;
  const close = () => setWindow(null);
  const mails = sent.filter((s) => s.payment === null);
  const undo = async (id: number) => {
    const why = prompt("Why is this payment removed? The reason is kept in the activity.");
    if (!why) return;
    setBusy(true); setError("");
    const r = await call(() => dropPayment(id, why));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    router.refresh();
  };
  const cancel = async () => {
    setBusy(true); setError("");
    const r = await call(() => stopInvoice(i.id, reason));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    router.refresh();
  };
  return (
    <div className="mx-auto max-w-[1000px]">
      <p className="mb-3 text-[14px]"><Link href="/office/invoices" className="text-soft hover:text-label">← Invoices</Link></p>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div><h1 className={pageTitle}>{i.number}</h1><p className="mt-1.5 text-soft">{i.client} · {day(i.date)}{i.due && ` · due ${day(i.due)}`} · {stateOf(i)}</p><div className="mt-1.5"><SignLine id={i.id} signed={signs[i.id]} ready={options.signature} open={i.cancelled === null} /></div></div>
        <div className="flex flex-wrap gap-2.5"><a href={`/office/pdf/invoice?id=${i.id}`} className={plain}>PDF</a>{open && <><button type="button" onClick={() => setWindow("whatsapp")} className={plain}>WhatsApp</button><button type="button" onClick={() => setWindow("email")} className={mails.length && level >= 2 ? plain : gold}>{mails.some((x) => x.state === "sent") ? "Email again" : "Send by email"}</button>{level >= 2 && <button type="button" onClick={() => setWindow("receive")} className={mails.length ? gold : plain}>Mark as received</button>}</>}</div>
      </div>
      {error && <div className="mb-5"><Message text={error} bad /></div>}
      {(window === "email" || window === "whatsapp") && <SendInvoice way={window} options={options} onClose={close} invoice={{ id: i.id, unsigned: !signs[i.id], email: client.email, phone: client.phone, bank, older, dues: dues.map((d) => d.id), words: { dues: [], currency: i.currency, number: i.number, date: i.date, client: i.client, contact: client.contact, lines: lines.map((l) => l.description), balance } }} />}
      {window === "receive" && <Receive invoice={i} own={balance} dues={dues} net={(i.subtotal - i.discount) / i.total} client={client} receipts={options.from} signature={options.signature} onClose={close} onPaid={onPaid} />}
      {mails.length > 0 && (
        <ul className={`${box} mb-6 divide-y divide-ink/10`}>{mails.slice(0, 6).map((m) => <li key={m.id} className="flex flex-wrap justify-between gap-x-4 gap-y-1 px-5 py-3 text-[14px]"><span className={`[overflow-wrap:anywhere] ${m.state === "failed" || m.state === "unsure" ? "text-red-500" : ""}`}>{m.state === "sent" ? `Sent to ${m.to} from ${m.sender}` : m.state === "opened" ? `Opened in WhatsApp for ${m.to}` : m.state === "sending" ? `Sending to ${m.to}…` : m.state === "unsure" ? `Not sure if it reached ${m.to}. ${options.bcc ? `Look at the copy in ${options.bcc} first.` : "Ask an admin to look for the copy first."}` : `Not sent to ${m.to}. ${m.problem}`}</span><span className="text-[13px] text-soft">{m.by}, {new Date(m.at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kathmandu" })}</span></li>)}</ul>
      )}
      {mails.some((x) => x.state === "sent") && <NotArrived />}
      <div className={`${box} mb-6 overflow-hidden`}>
        <table className="w-full text-[14px]">
          <thead className="text-left text-[12px] uppercase tracking-[0.06em] text-soft"><tr><th className="px-5 py-3 font-medium">Line</th><th className="px-5 py-3 text-right font-medium">Qty</th><th className="px-5 py-3 text-right font-medium">Rate</th><th className="px-5 py-3 text-right font-medium">Amount</th></tr></thead>
          <tbody className="divide-y divide-ink/10">{lines.map((l, n) => <tr key={n}><td className="px-5 py-2.5">{l.description}{l.detail && <span className="block text-[13px] text-soft">{l.detail}</span>}</td><td className="px-5 py-2.5 text-right tabular-nums">{l.qty}</td><td className="px-5 py-2.5 text-right tabular-nums">{m(l.rate)}</td><td className="px-5 py-2.5 text-right tabular-nums">{m(l.amount)}</td></tr>)}</tbody>
        </table>
        <div className="space-y-1.5 border-t border-ink/10 px-5 py-4 text-right text-[14px]">
          <p>Subtotal {m(i.subtotal)}</p>
          {i.discount > 0 && <p>Discount{i.off && ` ${i.off}%`} − {m(i.discount)}</p>}
          {i.vatOn && <p>VAT {m(i.vat)}</p>}
          <p className="text-[16px] font-semibold">Total {inOwn(i.total)}</p>
          <p>Paid {m(i.paid)} · Balance {inOwn(balance)}</p>
          {open && dues.length > 0 && <div className="border-t border-ink/10 pt-2">{dues.map((d) => <p key={d.id}>Past due, <Link href={`/office/invoices/${d.id}`} className="text-label underline underline-offset-4">{d.number}</Link> {inOwn(d.balance)}</p>)}<p className="text-[16px] font-semibold">Total to pay {inOwn(balance + dues.reduce((t, d) => t + d.balance, 0))}</p></div>}
          {i.currency !== "NPR" && <p className="text-[13px] text-soft">1 {i.currency} = Rs {i.fx}. In rupees about {cash(Math.round(i.total * i.fx))}</p>}
        </div>
      </div>
      <h2 className="mb-3 text-[18px] font-semibold">Payments received</h2>
      {payments.length ? (
        <ul className={`${box} mb-6 divide-y divide-ink/10`}>{payments.map((p) => <li key={p.id} className="flex flex-wrap justify-between gap-2 px-5 py-3 text-[14px]"><span>{day(p.paidOn)} · {p.method}{p.note && ` · ${p.note}`}{(p.tds + p.fee + p.other > 0 || p.npr !== null) && <span className="block text-[13px] text-soft">{[`Arrived ${m(p.amount - p.tds - p.fee - p.other)}`, p.tds > 0 && `TDS ${m(p.tds)}`, p.fee > 0 && `Bank fee ${m(p.fee)}`, p.other > 0 && `${p.otherName} ${m(p.other)}`, p.npr !== null && `Bank gave ${cash(p.npr)}`].filter(Boolean).join(" · ")}</span>}{p.receipt && level >= 2 && <ReceiptMail payment={p.id} sent={sent} email={client.email} ready={Boolean(options.from)} />}{p.receiptId && level >= 2 && <SignLine id={p.receiptId} signed={signs[p.receiptId]} ready={options.signature} open bare />}</span><span className="flex gap-4"><span className="tabular-nums">{inOwn(p.amount)}</span>{p.receipt ? <a href={`/office/pdf/receipt?id=${p.id}`} className="text-label underline underline-offset-4">Receipt</a> : level >= 2 && <button type="button" disabled={busy} onClick={async () => { const r = await call(() => addReceipt(p.id)); if (!r.ok) return setError(r.error); router.refresh(); }} className="text-soft hover:text-label">Make receipt</button>}{level >= 3 && <button type="button" disabled={busy} onClick={() => undo(p.id)} className="text-soft hover:text-red-500">Remove</button>}</span></li>)}</ul>
      ) : <p className="mb-6 text-soft">Nothing received yet.</p>}
      {sent.some((x) => x.payment !== null && x.state === "sent") && <NotArrived />}
      {i.cancelled !== null ? <p className="text-[14px] text-soft">Cancelled: {i.cancelled}</p> : (
        <>
          {payments.length === 0 && (
            <div className={`${box} mb-6 flex flex-wrap items-end gap-3 p-5`}>
              <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why is it cancelled?" aria-label="Reason" className={`${input} min-w-[220px] flex-1`} />
              <button type="button" disabled={busy || !reason.trim()} onClick={cancel} className={danger}>Cancel invoice</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ----- Bills from vendors -----

export function BillList({ bills, vendors, hasDepartment, level }: { bills: Bill[]; vendors: { id: number; name: string }[]; hasDepartment: boolean; level: number }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [paying, setPaying] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ vendor: String(vendors[0]?.id ?? ""), date: today(), due: "", billNo: "", description: "", amount: "", vat: "" });
  const [pay, setPay] = useState({ amount: "", paidOn: today(), method: "Bank transfer", note: "" });
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true); setError("");
    const r = await call(() => newBill({ ...f, vendor: Number(f.vendor) }));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setAdding(false); setF({ ...f, billNo: "", description: "", amount: "", vat: "", due: "" });
    router.refresh();
  };
  const paid = async (id: number) => {
    setBusy(true); setError("");
    const r = await call(() => payBillRecord(id, pay));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setPaying(null);
    router.refresh();
  };
  const remove = async (id: number) => {
    if (!confirm("Remove this bill?")) return;
    const r = await call(() => dropBill(id));
    if (!r.ok) return setError(r.error);
    router.refresh();
  };
  return (
    <div className="mx-auto max-w-[1100px]">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div><h1 className={pageTitle}>Bills</h1><p className="mt-1.5 max-w-[560px] text-soft">What we owe our vendors, and what we have paid them.</p></div>
        <div className="flex flex-wrap items-center gap-2.5">{bills.length > 0 && <YearPdf what="bills" dates={bills.map((b) => b.date)} />}{hasDepartment && vendors.length > 0 && <button type="button" onClick={() => setAdding(!adding)} className={gold}>{adding ? "Close" : "New bill"}</button>}</div>
      </div>
      {!hasDepartment && <p className={`${box} mb-5 px-5 py-4 text-[14px]`}>You are not in a department yet. Ask an admin to choose one for you under People.</p>}
      {hasDepartment && vendors.length === 0 && <p className={`${box} mb-5 px-5 py-4 text-[14px]`}>Add a vendor first, under Vendors.</p>}
      {error && <div className="mb-5"><Message text={error} bad /></div>}
      {adding && (
        <form onSubmit={save} className={`${box} mb-8 grid gap-5 p-5 md:grid-cols-2 md:p-7`}>
          <Field text="Vendor"><select value={f.vendor} onChange={(e) => setF({ ...f, vendor: e.target.value })} className={input}>{vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select></Field>
          <Field text="Bill number from the vendor (optional)"><input value={f.billNo} onChange={(e) => setF({ ...f, billNo: e.target.value })} className={input} /></Field>
          <Field text="Bill date"><input type="date" required value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} className={input} /></Field>
          <Field text="Due (optional)"><input type="date" value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} className={input} /></Field>
          <Field text="What is it for" wide><input required value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} className={input} /></Field>
          <Field text="Amount (Rs)"><input inputMode="decimal" required value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} className={input} /></Field>
          <Field text="VAT inside the amount (Rs, optional)"><input inputMode="decimal" value={f.vat} onChange={(e) => setF({ ...f, vat: e.target.value })} className={input} /></Field>
          <div className="md:col-span-2"><button type="submit" disabled={busy} className={gold}>Add bill</button></div>
        </form>
      )}
      {bills.length ? (
        <ul className={`${box} divide-y divide-ink/10 overflow-hidden`}>
          {bills.map((b) => {
            const total = b.amount;
            const balance = total - b.paid;
            return (
              <li key={b.id} className="px-5 py-3.5">
                <div className="grid gap-x-6 gap-y-1 md:grid-cols-[minmax(0,1fr)_140px_160px] md:items-center">
                  <span className="min-w-0"><span className="block font-medium [overflow-wrap:anywhere]">{b.vendor}{b.billNo && ` · ${b.billNo}`}</span><span className="block text-[13px] text-soft">{b.description} · {b.department}</span></span>
                  <span className="text-[14px] tabular-nums md:text-right">{Rs(total)}</span>
                  <span className="text-[13px] text-soft md:text-right">{balance <= 0 ? "Paid" : b.paid ? `Balance ${Rs(balance)}` : "Not paid"}{b.due && ` · due ${day(b.due)}`}</span>
                </div>
                {balance > 0 && level >= 2 && (paying === b.id ? (
                  <div className="mt-3 flex flex-wrap items-end gap-2.5">
                    <input inputMode="decimal" aria-label="Amount paid" value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} className={`${input} !w-36 py-2 text-[14px]`} />
                    <input type="date" aria-label="Date paid" value={pay.paidOn} onChange={(e) => setPay({ ...pay, paidOn: e.target.value })} className={`${input} !w-auto py-2 text-[14px]`} />
                    <select aria-label="How paid" value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })} className={`${input} !w-auto py-2 text-[14px]`}>{methods.map((m) => <option key={m}>{m}</option>)}</select>
                    <button type="button" disabled={busy} onClick={() => paid(b.id)} className={gold}>Record payment</button>
                    <button type="button" onClick={() => setPaying(null)} className="text-[14px] text-soft underline underline-offset-4">Close</button>
                  </div>
                ) : (
                  <button type="button" onClick={() => { setPaying(b.id); setPay({ amount: String(balance / 100), paidOn: today(), method: "Bank transfer", note: "" }); setError(""); }} className="mt-2 text-[13px] text-soft underline underline-offset-4 hover:text-label">Record a payment</button>
                ))}
                {level >= 3 && b.paid === 0 && <button type="button" onClick={() => remove(b.id)} className="mt-2 ml-4 text-[13px] text-soft underline underline-offset-4 hover:text-red-500">Remove</button>}
              </li>
            );
          })}
        </ul>
      ) : !adding && <Empty title="No bills yet" action={hasDepartment && vendors.length > 0 && "New bill"} onAction={() => setAdding(true)} />}
    </div>
  );
}

// ----- Vendors -----

type VendorValues = { name: string; contact: string; email: string; phone: string; address: string; pan: string; notes: string };
function VendorForm({ vendor, onDone }: { vendor?: Vendor; onDone: () => void }) {
  const router = useRouter();
  const [v, setV] = useState<VendorValues>({ name: vendor?.name ?? "", contact: vendor?.contact ?? "", email: vendor?.email ?? "", phone: vendor?.phone ?? "", address: vendor?.address ?? "", pan: vendor?.pan ?? "", notes: vendor?.notes ?? "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (key: keyof VendorValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV({ ...v, [key]: e.target.value });
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true); setError("");
    const r = await call(() => saveVendorRecord(vendor?.id ?? null, v));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    router.refresh();
    onDone();
  };
  return (
    <form onSubmit={submit} className="grid gap-5 md:grid-cols-2">
      <Field text="Name"><input required value={v.name} onChange={set("name")} className={input} /></Field>
      <Field text="Contact person (optional)"><input value={v.contact} onChange={set("contact")} className={input} /></Field>
      <Field text="Email (optional)"><input value={v.email} onChange={set("email")} className={input} /></Field>
      <Field text="Phone (optional)"><input value={v.phone} onChange={set("phone")} className={input} /></Field>
      <Field text="Address (optional)" wide><input value={v.address} onChange={set("address")} className={input} /></Field>
      <Field text="PAN (optional, digits only)"><input inputMode="numeric" value={v.pan} onChange={set("pan")} className={input} /></Field>
      <Field text="Notes (optional)"><input value={v.notes} onChange={set("notes")} className={input} /></Field>
      {error && <div className="md:col-span-2"><Message text={error} bad /></div>}
      <div className="flex gap-3 md:col-span-2"><button type="submit" disabled={busy} className={gold}>{vendor ? "Save vendor" : "Add vendor"}</button><button type="button" onClick={onDone} className="text-[14px] text-soft underline underline-offset-4">Cancel</button></div>
    </form>
  );
}

export function VendorList({ vendors, level }: { vendors: Vendor[]; level: number }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [error, setError] = useState("");
  const remove = async (id: number) => {
    if (!confirm("Remove this vendor?")) return;
    const r = await call(() => dropVendor(id));
    if (!r.ok) return setError(r.error);
    router.refresh();
  };
  return (
    <div className="mx-auto max-w-[1100px]">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div><h1 className={pageTitle}>Vendors</h1><p className="mt-1.5 max-w-[560px] text-soft">The people and businesses we buy from.</p></div>
        <button type="button" onClick={() => setAdding(!adding)} className={gold}>{adding ? "Close" : "New vendor"}</button>
      </div>
      {error && <div className="mb-5"><Message text={error} bad /></div>}
      {adding && <div className={`${box} mb-8 p-5 md:p-7`}><VendorForm onDone={() => setAdding(false)} /></div>}
      {vendors.length ? (
        <ul className={`${box} divide-y divide-ink/10 overflow-hidden`}>
          {vendors.map((v) => (
            <li key={v.id} className="px-5 py-3.5">
              <div className="grid gap-x-6 gap-y-1 md:grid-cols-[minmax(0,1fr)_120px] md:items-center">
                <span className="min-w-0"><span className="block font-medium">{v.name}</span><span className="block text-[13px] text-soft">{[v.contact, v.email, v.phone].filter(Boolean).join(" · ") || "No contact yet"}</span></span>
                <span className="text-[13px] text-soft md:text-right">{v.bills} {v.bills === 1 ? "bill" : "bills"}</span>
              </div>
              {editing === v.id ? <div className="mt-4"><VendorForm vendor={v} onDone={() => setEditing(null)} /></div> : (
                <div className="mt-2 flex gap-4 text-[13px] text-soft">
                  <button type="button" onClick={() => setEditing(v.id)} className="underline underline-offset-4 hover:text-label">Change</button>
                  {level >= 3 && v.bills === 0 && <button type="button" onClick={() => remove(v.id)} className="underline underline-offset-4 hover:text-red-500">Remove</button>}
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : <Empty title="No vendors yet" />}
    </div>
  );
}
