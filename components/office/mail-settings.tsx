"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { dropSender, setBank, setCopies, setOwnPassword, setSender } from "@/app/office/actions";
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

const kinds: [Kind, string][] = [["shared", "Everyone who sends invoices"], ["personal", "Only its owner"], ["receipts", "Receipts, sent by themselves"]];
export function Senders({ senders, people, bcc }: { senders: Sender[]; people: { id: number; name: string }[]; bcc: string }) {
  const { busy, error, setError, save } = useSave();
  const [form, setForm] = useState<(SenderInput & { id: number | null; ready: boolean }) | null>(null);
  const [copies, setCopy] = useState(bcc);
  const [saved, setSaved] = useState(false);
  const about = (s: Sender) => [s.kind === "shared" ? "Everyone" : s.kind === "receipts" ? "Receipts" : s.ownerName || "Choose the owner", s.ready ? "ready" : "no password yet"].join(" · ");
  return (
    <Part title="Email addresses" about="Invoices and receipts go out from these. Each one needs the password of its mailbox at Hostinger. It is checked when you save, stored locked, and never shown again.">
      <ul className="divide-y divide-ink/10 border-y border-ink/10">{senders.map((s) => <li key={s.id}><button type="button" onClick={() => { setError(""); setForm({ ...s, password: "" }); }} className="group flex w-full items-center gap-4 py-2.5 text-left"><span className="min-w-0 flex-1 [overflow-wrap:anywhere] group-hover:text-label">{s.address}<span className="block text-[13px] text-soft">{about(s)}</span></span><span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${s.ready ? "bg-emerald-500" : "bg-ink/20"}`} /><span className="text-[13px] text-soft">Change</span></button></li>)}</ul>
      <button type="button" onClick={() => { setError(""); setForm({ id: null, ready: false, address: "", kind: "shared", owner: null, mailbox: "", password: "" }); }} className={`${plain} mt-4`}>Add an address</button>
      <form className="mt-6 flex flex-wrap items-end gap-3" onSubmit={async (e) => { e.preventDefault(); setSaved(await save(() => setCopies(copies))); }}><div className="min-w-[240px] flex-1"><Label text="A copy of everything goes to"><input required type="email" value={copies} onChange={(e) => { setCopy(e.target.value); setSaved(false); }} className={input} /></Label></div><button disabled={busy || copies === bcc} className={plain}>Save</button></form>
      {!form && (error || saved) && <div className="mt-3"><Message text={error || "Saved."} bad={Boolean(error)} /></div>}
      {form && <Dialog title={form.id === null ? "Add an address" : form.address} onClose={() => setForm(null)}><form className="grid gap-4" onSubmit={async (e) => { e.preventDefault(); if (await save(() => setSender(form.id, form))) setForm(null); }}>
        <Label text="Address"><input required type="email" autoComplete="off" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={input} /></Label>
        <Label text="Who can use it"><select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as Kind })} className={input}>{kinds.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></Label>
        {form.kind === "personal" && <Label text="Owner" hint="They can also type the password themselves, under My account."><select value={form.owner ?? ""} onChange={(e) => setForm({ ...form, owner: Number(e.target.value) || null })} className={input}><option value="">Choose a person</option>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Label>}
        <Label text="Password of the mailbox" hint={form.ready ? "Leave it empty to keep the one that is stored." : undefined}><input type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={input} /></Label>
        <Label text="Mailbox (only for an alias)" hint="If this address is an alias, write the address of the real mailbox and use its password."><input type="email" autoComplete="off" value={form.mailbox} onChange={(e) => setForm({ ...form, mailbox: e.target.value })} className={input} /></Label>
        {error && <Message text={error} bad />}
        <div className="flex flex-wrap gap-3"><button disabled={busy} className={gold}>{busy ? "Checking…" : "Save"}</button>{form.id !== null && <button type="button" disabled={busy} onClick={async () => { if (confirm(`Remove ${form.address} from the list? The mailbox itself stays.`) && await save(() => dropSender(form.id!))) setForm(null); }} className={danger}>Remove</button>}</div>
      </form></Dialog>}
    </Part>
  );
}

/** Under My account */
export function OwnAddress({ sender }: { sender: Sender }) {
  const { busy, error, save } = useSave();
  const [password, setPassword] = useState("");
  const [saved, setSaved] = useState(false);
  return (
    <form className="mt-4" onSubmit={async (e) => { e.preventDefault(); setSaved(false); if (await save(() => setOwnPassword(sender.id, password))) { setPassword(""); setSaved(true); } }}>
      <Label text={`Password of ${sender.address}`} hint={sender.ready ? "Ready. Type a new one only if it changed." : "Then you can send invoices from your own address. Nobody else can use or see it."}><input required type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} /></Label>
      {(error || saved) && <div className="mt-3"><Message text={error || "Saved and checked."} bad={Boolean(error)} /></div>}
      <button disabled={busy} className={`${plain} mt-3`}>{busy ? "Checking…" : "Save password"}</button>
    </form>
  );
}
