"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { chatInvoice, emailInvoice, emailReceipt, payInvoice } from "@/app/office/actions";
import { call, Dialog, gold, input, Message, plain } from "@/components/admin/ui";
import { countPayment } from "@/lib/office/parts";
import { amountText, invoiceSubject, invoiceText, NO_BANK, type ForWords } from "@/lib/office/send-words";
import type { Bank } from "@/lib/office/banks";
import type { SendOptions, Sent } from "@/lib/office/send";
import DatePick, { DateLook, keepLook, lastLook } from "./date-pick";
import type { DateStyle } from "@/lib/nepali";
import Dues from "./dues";
import { SignTick } from "./sign";
import type { Due } from "@/lib/office/money";
import { cash, money } from "./time";

const Label = ({ text, hint, children }: { text: string; hint?: string; children: React.ReactNode }) => <label className="block text-[14px] font-medium"><span className="mb-1.5 block">{text}</span>{children}{hint && <span className="mt-1.5 block text-[13px] font-normal text-soft">{hint}</span>}</label>;
/** Marks one press of the button, so a double click or a slow line never sends or pays twice */
const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
const bankName = (b: Bank) => `${b.bank}, ending in ${b.account.slice(-4)}${b.holder ? ` (${b.holder})` : ""}`;
export const SAVED = "Work emails sent from here are saved by Griffity Studios.";
const today = () => new Date(Date.now() + 5.75 * 3600_000).toISOString().slice(0, 10);
const methods = ["Cash", "Bank transfer", "Cheque", "eSewa or Khalti", "Other"];

type Invoice = { id: number; words: ForWords; email: string; phone: string; bank: number | null; /** Nobody signed it yet */ unsigned: boolean; /** Older open invoices of this client in the same currency, and the ones already on it */ older: Due[]; dues: number[] };

/** Email or WhatsApp. The words follow the chosen bank account until someone changes them. */
export function SendInvoice({ way, invoice, options: o, onClose }: { way: "email" | "whatsapp"; invoice: Invoice; options: SendOptions; onClose: () => void }) {
  const router = useRouter();
  const key = useRef(newKey());
  const pick = o.banks.find((b) => b.id === invoice.bank) ?? null;
  const [bank, setBank] = useState<Bank | null>(pick);
  const [to, setTo] = useState(way === "email" ? invoice.email : invoice.phone);
  const [subject, setSubject] = useState(invoiceSubject(invoice.words));
  const [body, setBody] = useState(invoiceText({ ...invoice.words, dues: invoice.older.filter((o) => invoice.dues.includes(o.id)) }, pick, way));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [link, setLink] = useState("");
  const [dues, setChosen] = useState(invoice.dues);
  const [sign, setSign] = useState(false);
  const wordsFor = (ids: number[]): ForWords => ({ ...invoice.words, dues: invoice.older.filter((o) => ids.includes(o.id)) });
  const words = wordsFor(dues);
  const total = words.balance + words.dues.reduce((t, d) => t + d.balance, 0);
  const setDues = (ids: number[]) => {
    setChosen(ids);
    // Own words stay. Only the amounts in them change.
    setBody(untouched ? invoiceText(wordsFor(ids), bank, way) : body.replace(amountText(words), () => amountText(wordsFor(ids))));
  };
  const untouched = body === invoiceText(words, bank, way);
  const choose = (id: string) => {
    const next = o.banks.find((b) => b.id === Number(id)) ?? null;
    setBank(next);
    if (untouched) return setBody(invoiceText(words, next, way));
    // Own words stay. Only the account in them changes.
    const block = (b: Bank | null) => { const t = invoiceText(words, b, way), start = t.indexOf("below:\n\n") + 8; return t.slice(start, t.indexOf(`\n\n${amountText(words)}`, start)); };
    setBody(body.replace(block(bank), () => block(next)));
  };
  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError("");
    if (way === "whatsapp") {
      // Opened before the answer comes, otherwise the browser blocks it
      const tab = window.open("", "_blank");
      const r = await call(() => chatInvoice(invoice.id, { key: key.current, bank: bank?.id ?? 0, phone: to, body, dues, sign }));
      setBusy(false);
      if (!r.ok) { tab?.close(); return setError(r.error); }
      router.refresh();
      if (!tab) return setLink(r.value);
      tab.opener = null;
      tab.location.href = r.value;
      return onClose();
    }
    const r = await call(() => emailInvoice(invoice.id, { key: key.current, bank: bank?.id ?? 0, to, subject, body, dues, sign }));
    setBusy(false);
    if (r.ok && r.value.state === "sent") { router.refresh(); return onClose(); }
    // When nothing came back, the same key stays: pressing again cannot send it twice
    if (r.ok) { key.current = newKey(); router.refresh(); setError(r.value.state === "unsure" ? `The connection broke while sending. ${o.bcc ? `Look in ${o.bcc} first: if the copy is there, it was sent.` : "Ask an admin to look for the copy before you send it again."}` : `Not sent. ${r.value.problem}`); }
    else setError(r.error);
  };
  if (!o.banks.length) return <Dialog title="Send invoice" onClose={onClose}><p className="text-[15px]">Add your bank account first. An admin does this under Settings → Bank accounts.</p></Dialog>;
  if (way === "email" && !o.from) return <Dialog title="Email invoice" onClose={onClose}><p className="text-[15px]">The address for invoices cannot send yet. An admin adds the password of the mailbox under Settings → Email addresses.</p></Dialog>;
  return (
    <Dialog title={`${way === "email" ? "Email" : "WhatsApp"} ${invoice.words.number}`} onClose={onClose} wide>
      <form onSubmit={send} className="grid gap-5">
        <div className="grid gap-5 md:grid-cols-2">
          {way === "email" && <Label text="From"><input readOnly tabIndex={-1} value={o.from} className={`${input} text-soft`} /></Label>}
          <Label text="Bank account"><select required value={bank?.id ?? ""} onChange={(e) => choose(e.target.value)} className={input}><option value="">Choose one</option>{o.banks.map((b) => <option key={b.id} value={b.id}>{bankName(b)}</option>)}</select></Label>
          {way === "email" ? <Label text="To" hint={SAVED}><input required value={to} onChange={(e) => setTo(e.target.value)} placeholder="client@company.com" className={input} /></Label> : <Label text="WhatsApp number"><input required inputMode="tel" value={to} onChange={(e) => setTo(e.target.value)} placeholder="+977 98…" className={input} /></Label>}
          {way === "email" && <Label text="Subject"><input required maxLength={200} value={subject} onChange={(e) => setSubject(e.target.value)} className={input} /></Label>}
        </div>
        <Dues title="Add past due amounts" about="They are added to the message and the PDF. The old invoices stay as they are." open={invoice.older} chosen={dues} setChosen={setDues} />
        {dues.length > 0 && <p className="text-[15px] font-medium">Total to pay: {cash(total, words.currency)}</p>}
        <Label text="Message"><textarea required rows={14} value={body} onChange={(e) => setBody(e.target.value)} className={input} /></Label>
        {!untouched && <button type="button" onClick={() => setBody(invoiceText(words, bank, way))} className="-mt-3 justify-self-start text-[13px] text-soft underline underline-offset-4 hover:text-label">Write it again</button>}
        {!body.includes(money(total, words.currency)) && <p className="text-[14px] text-label">Your message does not mention the total, {cash(total, words.currency)}. The PDF does.</p>}
        {invoice.unsigned && <SignTick ready={o.signature} checked={sign} onChange={setSign} />}
        <p className="text-[14px] text-soft">{way === "email" ? <>The PDF is attached by itself. <a href={`/office/pdf/invoice?id=${invoice.id}${bank ? `&bank=${bank.id}` : ""}&dues=${dues.join(",")}${sign ? "&sign=1" : ""}`} target="_blank" className="text-label underline underline-offset-4">Look at it</a>.</> : "A private link to the PDF is added at the end. It works for 90 days. You press send in WhatsApp."}{o.test && way === "email" && " This is the test site, but the email really goes out."}</p>
        {error && <Message text={error} bad />}
        {link && <p className="text-[14px]"><a href={link} target="_blank" rel="noreferrer" className="text-label underline underline-offset-4">Open WhatsApp</a></p>}
        <div className="flex flex-wrap gap-3"><button disabled={busy || !bank || body.includes(NO_BANK)} className={gold}>{busy ? (way === "email" ? "Sending…" : "Opening…") : way === "email" ? "Send email" : "Open WhatsApp"}</button><button type="button" onClick={onClose} className={plain}>Cancel</button></div>
      </form>
    </Dialog>
  );
}

const paisa = (v: string) => { const n = Number(v.replace(/[,\s]/g, "")); return Number.isFinite(n) ? Math.round(n * 100) : NaN; };
/** One press when everything arrived. Everything else can be changed first. */
export function Receive({ invoice: i, own, net: ownNet, dues, client, receipts, signature, onClose, onPaid }: { invoice: { id: number; number: string; currency: string; fx: number }; own: number; net: number; /** Past due invoices on this one. They are paid first. */ dues: Due[]; client: { email: string; tds: string }; receipts: string; signature: boolean; onClose: () => void; /** Nothing is left to pay: what arrived, and if the receipt went out */ onPaid: (amount: string, mailed: boolean) => void }) {
  const router = useRouter();
  const key = useRef(newKey());
  const [v, setV] = useState({ amount: null as string | null, tds: client.tds, tdsAs: "percent" as "percent" | "rupees", fee: "", other: "", otherName: "", npr: "", paidOn: today(), method: "Bank transfer", note: "" });
  const [mail, setMail] = useState(Boolean(receipts));
  const [signed, setSigned] = useState(false);
  const [style, setStyle] = useState<DateStyle>("en");
  useEffect(() => setStyle(lastLook("receipt")), []);
  const [to, setTo] = useState(client.email);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (name: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV({ ...v, [name]: e.target.value });
  const foreign = i.currency !== "NPR", sign = foreign ? i.currency : "Rs";
  const m = (value: number) => money(value, i.currency);
  const [chosen, setChosen] = useState(dues.map((d) => d.id));
  const open = [...dues.filter((d) => chosen.includes(d.id)), { number: i.number, balance: own, net: ownNet }];
  const balance = open.reduce((t, o) => t + o.balance, 0);
  const net = Math.min(...open.map((o) => o.net));
  const percent = v.tdsAs === "percent";
  const sum = countPayment({ received: v.amount?.trim() ? paisa(v.amount) : null, rate: percent ? Number(v.tds.replace(/[%\s]/g, "")) || null : null, tds: percent ? 0 : paisa(v.tds), fee: paisa(v.fee), other: paisa(v.other) }, open);
  const good = Number.isFinite(sum.total) && Number.isFinite(sum.received);
  const left = balance - sum.total;
  const bad = !good || left < 0 || sum.received < 0 || sum.total <= 0;
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError("");
    const r = await call(() => payInvoice(i.id, { ...v, amount: v.amount ?? "", dues: chosen, sign: signed, style, key: key.current }, mail ? to : null));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    keepLook("receipt", style);
    router.refresh();
    onClose();
    if (left === 0) onPaid(`${sign} ${m(sum.received)}`, r.value.state === "sent");
  };
  return (
    <Dialog title="Money received" onClose={onClose}>
      <form onSubmit={save} className="grid gap-5">
        <Dues title="Also for past due" open={dues} chosen={chosen} setChosen={setChosen} />
        <Label text={`Arrived in your bank (${sign})`} hint={v.amount !== null ? undefined : "Everything that is still to pay. Change it for a part payment."}><input inputMode="decimal" value={v.amount ?? (good ? m(sum.received) : "")} onChange={set("amount")} onFocus={(e) => e.target.select()} onBlur={() => v.amount?.trim() === "" && setV({ ...v, amount: null })} className={`${input} text-[20px]`} /></Label>
        {foreign && <Label text="What the bank gave in rupees (optional)" hint={`For your reports. Empty counts as about Rs ${good ? money(Math.round(sum.received * i.fx)) : "0"}.`}><input inputMode="decimal" value={v.npr} onChange={set("npr")} className={input} /></Label>}
        <div className="grid grid-cols-2 gap-4">
          <DatePick label="Date" value={v.paidOn} onChange={(paidOn) => setV({ ...v, paidOn })} />
          <Label text="How"><select value={v.method} onChange={set("method")} className={input}>{methods.map((m) => <option key={m}>{m}</option>)}</select></Label>
        </div>
        <details open={Boolean(client.tds)} className="rounded-[10px] border border-ink/15 px-4 py-3">
          <summary className="cursor-pointer text-[14px] font-medium">TDS, bank fee or something else</summary>
          <div className="mt-4 grid gap-4">
            <div className="grid grid-cols-[minmax(0,1fr)_130px] items-end gap-3"><Label text="TDS"><input inputMode="decimal" value={v.tds} onChange={set("tds")} placeholder={percent ? "1.5" : "0"} className={input} /></Label><select aria-label="TDS in" value={v.tdsAs} onChange={(e) => setV({ ...v, tdsAs: e.target.value as "percent", tds: "" })} className={input}><option value="percent">Percent</option><option value="rupees">{foreign ? i.currency : "Rupees"}</option></select></div>
            {percent && sum.tds > 0 && good && <p className="-mt-2 text-[13px] text-soft">{sign} {m(sum.tds)}{net < 1 && ", counted before VAT"}</p>}
            <Label text={`Bank fee (${sign})`}><input inputMode="decimal" value={v.fee} onChange={set("fee")} placeholder="0" className={input} /></Label>
            <div className="grid grid-cols-[minmax(0,1fr)_130px] gap-3"><Label text="Something else"><input value={v.otherName} maxLength={40} onChange={set("otherName")} placeholder="Rounding" className={input} /></Label><Label text={`Amount (${sign})`}><input inputMode="decimal" value={v.other} onChange={set("other")} placeholder="0" className={input} /></Label></div>
          </div>
        </details>
        <Label text="Note (optional)"><input value={v.note} maxLength={200} onChange={set("note")} className={input} /></Label>
        <p className={`text-[15px] font-medium ${bad ? "text-red-500" : ""}`} aria-live="polite">{!good ? "Check the amounts." : left < 0 || sum.received < 0 ? `More than what is still to pay, ${sign} ${m(balance)}.` : left ? `Still to pay after this: ${sign} ${m(left)}` : "Paid in full."}{!bad && open.length > 1 && <span className="mt-1.5 block text-[13px] font-normal text-soft">{open.map((o, n) => <span key={o.number} className="block">{o.number}: {sign} {m(sum.each[n].amount)}{sum.each[n].amount < o.balance ? `, ${sign} ${m(o.balance - sum.each[n].amount)} left` : ", paid in full"}</span>)}</span>}</p>
        <DateLook value={style} onChange={setStyle} day={v.paidOn} />
        <SignTick ready={signature} checked={signed} onChange={setSigned} />
        <div>
          <label className="flex items-center gap-3 text-[14px] font-medium"><input type="checkbox" checked={mail} disabled={!receipts} onChange={(e) => setMail(e.target.checked)} className="h-4 w-4 accent-gold" />Email the receipt to the client</label>
          {mail && <input required aria-label="Client's email" value={to} onChange={(e) => setTo(e.target.value)} placeholder="client@company.com" className={`${input} mt-2.5`} />}
          <p className="mt-1.5 text-[13px] text-soft">{receipts ? mail && `From ${receipts}. ${SAVED}` : "The mailbox has no password yet (Settings → Email addresses). The receipt is made and can be sent later."}</p>
        </div>
        {error && <Message text={error} bad />}
        <button disabled={busy || bad} className={gold}>{busy ? "Saving…" : "Confirm"}</button>
      </form>
    </Dialog>
  );
}

/** Under each payment: was the receipt sent? */
export function ReceiptMail({ payment, sent, email, ready }: { payment: number; sent: Sent[]; email: string; ready: boolean }) {
  const router = useRouter();
  const key = useRef(newKey());
  const [open, setOpen] = useState(false);
  const last = sent.find((s) => s.payment === payment);
  const [to, setTo] = useState(last?.to || email);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError("");
    const r = await call(() => emailReceipt(payment, key.current, to));
    setBusy(false);
    if (r.ok) { key.current = newKey(); router.refresh(); }
    if (r.ok && r.value.state === "sent") return setOpen(false);
    setError(r.ok ? `Not sent. ${r.value.problem}` : r.error);
  };
  const good = last?.state === "sent" || last?.state === "sending";
  return (
    <span className={`mt-1 block text-[13px] ${good || !last ? "text-soft" : "text-red-500"}`}>
      {!last ? "Receipt not emailed" : last.state === "sent" ? `Receipt sent to ${last.to}` : last.state === "sending" ? "Sending the receipt…" : last.state === "unsure" ? "Not sure if the receipt was sent. Look at the copy first." : `Receipt not sent. ${last.problem}`}
      {ready && last?.state !== "sending" && <button type="button" onClick={() => { setError(""); setOpen(true); }} className="ml-2 text-label underline underline-offset-4">{last ? "Send again" : "Send"}</button>}
      {open && <Dialog title="Email the receipt" onClose={() => setOpen(false)}><form onSubmit={send} className="grid gap-4 text-ink"><Label text="To"><input required value={to} onChange={(e) => setTo(e.target.value)} className={input} /></Label>{error && <Message text={error} bad />}<button disabled={busy} className={gold}>{busy ? "Sending…" : "Send receipt"}</button></form></Dialog>}
    </span>
  );
}
