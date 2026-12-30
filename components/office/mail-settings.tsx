"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { dropSender, setBank, setCopies, setMailbox, setSender } from "@/app/office/actions";
import { box, call, danger, Dialog, gold, input, Message, plain } from "@/components/admin/ui";
import type { Bank, BankInput } from "@/lib/office/banks";
import type { Kind, Sender, SenderInput } from "@/lib/office/mailer";

type Result = { ok: true; value: unknown } | { ok: false; error: string };
const Label = ({ text, hint, children }: { text: string; hint?: string; children: React.ReactNode }) => <label className="block text-[14px] font-medium"><span className="mb-1.5 block">{text}</span>{children}{hint && <span className="mt-1.5 block text-[13px] font-normal text-soft">{hint}</span>}</label>;
const Part = ({ title, about, children }: { title: string; about: string; children: React.ReactNode }) => <section className={`${box} mb-5 p-5 md:p-7`}><h2 className="text-[18px] font-semibold">{title}</h2><p className="mb-5 mt-1 text-[14px] text-soft">{about}</p>{children}</section>;

function useSave() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = async (work: () => Promise<Result>) => {
    setBusy(true); setError("");
    const r = await call<unknown>(work);
    setBusy(false);
    if (r.ok) router.refresh(); else setError(r.error);
    return r.ok;
  };
  return { busy, error, setError, save };
}

const noBank: BankInput = { holder: "", account: "", bank: "", branch: "", place: "", swift: "", swiftLong: "", active: true };
export function Banks({ banks }: { banks: Bank[] }) {
  const { busy, error, setError, save } = useSave();
  const [form, setForm] = useState<(BankInput & { id: number | null }) | null>(null);
  const field = (name: Exclude<keyof BankInput, "active">, label: string, needed = false) => <Label text={needed ? label : `${label} (optional)`}><input required={needed} autoComplete="off" value={form![name]} onChange={(e) => setForm({ ...form!, [name]: e.target.value })} className={input} /></Label>;
  return (
    <Part title="Bank accounts" about="You choose one each time you send an invoice. It goes into the message and onto the PDF. An invoice that was sent keeps its account.">
      {banks.length > 0 && <ul className="divide-y divide-ink/10 border-y border-ink/10">{banks.map((b) => <li key={b.id}><button type="button" onClick={() => { setError(""); setForm(b); }} className="group flex w-full items-center gap-4 py-2.5 text-left"><span className={`min-w-0 flex-1 group-hover:text-label ${b.active ? "" : "text-soft line-through"}`}>{b.bank}{b.branch && `, ${b.branch}`}<span className="block text-[13px] text-soft">{b.holder} · {b.account}</span></span><span className="text-[13px] text-soft">{b.active ? "Change" : "Not used"}</span></button></li>)}</ul>}
      <button type="button" onClick={() => { setError(""); setForm({ ...noBank, id: null }); }} className={`${plain} ${banks.length ? "mt-4" : ""}`}>Add a bank account</button>
      {form && <Dialog title={form.id === null ? "Add a bank account" : form.bank} onClose={() => setForm(null)}><form className="grid gap-4" onSubmit={async (e) => { e.preventDefault(); if (await save(() => setBank(form.id, form))) setForm(null); }}>
        {field("holder", "Account name", true)}{field("account", "Account number", true)}{field("bank", "Bank", true)}{field("branch", "Branch")}{field("place", "Location")}{field("swift", "SWIFT, 8 characters")}{field("swiftLong", "SWIFT, 11 characters")}
        {form.id !== null && <label className="flex items-center gap-3 text-[14px]"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="h-4 w-4 accent-gold" />In use</label>}
        {error && <Message text={error} bad />}
        <button disabled={busy} className={gold}>{busy ? "Saving…" : "Save"}</button>
      </form></Dialog>}
    </Part>
  );
}

const kinds: [Kind, string][] = [["shared", "Everyone who sends emails"], ["personal", "Only its owner"], ["receipts", "Automatic emails, like codes"]];
export function Senders({ senders, people, bcc, invoices, mailbox }: { mailbox: { address: string; ready: boolean }; senders: Sender[]; people: { id: number; name: string }[]; bcc: string; invoices: string }) {
  const { busy, error, setError, save } = useSave();
  const [form, setForm] = useState<(SenderInput & { id: number | null; own: boolean }) | null>(null);
  const [copies, setCopy] = useState(bcc);
  const [money, setMoney] = useState(invoices);
  const [saved, setSaved] = useState(false);
  const [main, setMain] = useState(mailbox.address);
  const [password, setPassword] = useState("");
  const [checked, setChecked] = useState(false);
  const about = (s: Sender) => [s.address === invoices ? "Everyone · invoices and receipts" : s.kind === "shared" ? "Everyone" : s.kind === "receipts" ? "Automatic emails" : s.ownerName || "Choose the owner", s.own && "own mailbox"].filter(Boolean).join(" · ");
  return (
    <Part title="Email addresses" about="Invoices and receipts go out from these. They are aliases of one mailbox at Hostinger, so one password is enough. It is checked when you save, stored locked, and never shown again.">
      <form className="mb-6" onSubmit={async (e) => { e.preventDefault(); setChecked(false); if (await save(() => setMailbox(main, password))) { setPassword(""); setChecked(true); } }}>
        <div className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]"><Label text="The real mailbox"><input required type="email" autoComplete="off" value={main} onChange={(e) => setMain(e.target.value)} className={input} /></Label><Label text="Its password"><input required type="password" autoComplete="new-password" placeholder={mailbox.ready ? "Stored" : ""} value={password} onChange={(e) => { setPassword(e.target.value); setChecked(false); }} className={input} /></Label><button disabled={busy} className={mailbox.ready ? plain : gold}>{busy ? "Checking…" : "Save"}</button></div>
        {checked && <div className="mt-3"><Message text="Hostinger accepted it. Every address below can send now." /></div>}
      </form>
      <ul className="divide-y divide-ink/10 border-y border-ink/10">{senders.map((s) => <li key={s.id}><button type="button" onClick={() => { setError(""); setForm({ ...s, password: "" }); }} className="group flex w-full items-center gap-4 py-2.5 text-left"><span className="min-w-0 flex-1 [overflow-wrap:anywhere] group-hover:text-label">{s.address}<span className="block text-[13px] text-soft">{about(s)}</span></span><span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${s.ready && (s.kind !== "personal" || s.owner) ? "bg-emerald-500" : "bg-ink/20"}`} /><span className="text-[13px] text-soft">Change</span></button></li>)}</ul>
      <button type="button" onClick={() => { setError(""); setForm({ id: null, own: false, address: "", kind: "shared", owner: null, mailbox: "", password: "", title: "", phone: "" }); }} className={`${plain} mt-4`}>Add an address</button>
      <form className="mt-6 flex flex-wrap items-end gap-3" onSubmit={async (e) => { e.preventDefault(); setSaved(await save(() => setCopies(copies, money))); }}><div className="w-full"><Label text="Invoices and receipts go out from" hint="It is also printed on invoices, receipts and quotations, and answers from clients come to it."><select value={money} onChange={(e) => { setMoney(e.target.value); setSaved(false); }} className={input}>{!senders.some((s) => s.kind === "shared" && s.address === money) && <option value={money}>{money}</option>}{senders.filter((s) => s.kind === "shared").map((s) => <option key={s.id}>{s.address}</option>)}</select></Label></div><div className="min-w-[240px] flex-1"><Label text="A copy of everything goes to" hint="Only admins see this address. Everyone who sends emails is told that work emails are saved by the company."><input required type="email" value={copies} onChange={(e) => { setCopy(e.target.value); setSaved(false); }} className={input} /></Label></div><button disabled={busy || (copies === bcc && money === invoices)} className={plain}>Save</button></form>
      {!form && (error || saved) && <div className="mt-3"><Message text={error || "Saved."} bad={Boolean(error)} /></div>}
      {form && <Dialog title={form.id === null ? "Add an address" : form.address} onClose={() => setForm(null)}><form className="grid gap-4" onSubmit={async (e) => { e.preventDefault(); if (await save(() => setSender(form.id, form))) setForm(null); }}>
        <Label text="Address"><input required type="email" autoComplete="off" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={input} /></Label>
        <Label text="Who can use it"><select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as Kind })} className={input}>{kinds.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></Label>
        {form.kind === "personal" && <Label text="Owner"><select value={form.owner ?? ""} onChange={(e) => setForm({ ...form, owner: Number(e.target.value) || null })} className={input}><option value="">Choose a person</option>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Label>}
        <div className="grid gap-4 sm:grid-cols-2"><Label text="Name in the signature"><input required maxLength={60} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={input} /></Label><Label text="Phone" hint="Empty: the company number."><input maxLength={40} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={input} /></Label></div>
        <details open={form.own} className="rounded-[10px] border border-ink/15 px-4 py-3"><summary className="cursor-pointer text-[14px] font-medium">It has a mailbox of its own</summary><div className="mt-3"><Label text="Password of that mailbox" hint={form.own ? "Leave it empty to keep the one that is stored." : "Leave it empty for an alias."}><input type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={input} /></Label></div></details>
        {error && <Message text={error} bad />}
        <div className="flex flex-wrap gap-3"><button disabled={busy} className={gold}>{busy ? "Checking…" : "Save"}</button>{form.id !== null && <button type="button" disabled={busy} onClick={async () => { if (confirm(`Remove ${form.address} from the list? The mailbox itself stays.`) && await save(() => dropSender(form.id!))) setForm(null); }} className={danger}>Remove</button>}</div>
      </form></Dialog>}
    </Part>
  );
}
