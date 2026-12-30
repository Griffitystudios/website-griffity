"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { setLetterhead, setCodeForAll, setDepartment, setPaper, setType, setVat } from "@/app/office/actions";
import { box, call, Dialog, gold, input, Message, pageTitle, plain } from "@/components/admin/ui";
import { Banks, Senders } from "./mail-settings";
import type { Bank } from "@/lib/office/banks";
import type { Sender } from "@/lib/office/mailer";
import type { Letterhead, Department, Paper, ReferenceType, Vat } from "@/lib/office/settings";
import { day } from "./references";

type Note = { text: string; bad?: boolean } | null;
type Result = { ok: true; value: unknown } | { ok: false; error: string };
const Label = ({ text, children }: { text: string; children: React.ReactNode }) => <label className="block text-[14px] font-medium"><span className="mb-1.5 block">{text}</span>{children}</label>;
const Part = ({ title, about, children }: { title: string; about: string; children: React.ReactNode }) => (
  <section className={`${box} mb-5 p-5 md:p-7`}><h2 className="text-[18px] font-semibold">{title}</h2><p className="mb-5 mt-1 text-[14px] text-soft">{about}</p>{children}</section>
);

function Switch({ on, label, disabled, onClick }: { on: boolean; label: string; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={onClick} className="flex items-center gap-3 text-[15px] font-medium disabled:opacity-50">
      <span className={`relative h-[28px] w-[50px] rounded-full border transition-colors ${on ? "border-gold bg-gold" : "border-ink/25 bg-ink/10"}`}><span className={`absolute top-[3px] h-5 w-5 rounded-full transition-[left] ${on ? "left-[25px] bg-navy" : "left-[3px] bg-soft"}`} /></span>
      {on ? "On" : "Off"}
    </button>
  );
}

function useSave() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<Note>(null);
  const save = async (work: () => Promise<Result>, good = "Saved.") => {
    setBusy(true);
    setNote(null);
    const r = await call<unknown>(work);
    setBusy(false);
    setNote(r.ok ? { text: good } : { text: r.error, bad: true });
    if (r.ok) router.refresh();
    return r.ok;
  };
  return { busy, note, setNote, save };
}

function Company({ first }: { first: Paper }) {
  const { busy, note, save } = useSave();
  const [form, setForm] = useState(first);
  const field = (key: keyof Paper, label: string, wide = false) => <div className={wide ? "sm:col-span-2" : ""}><Label text={label}><input value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={input} /></Label></div>;
  return (
    <Part title="Company details on papers" about="Used on reference numbers, invoices, letters and payslips. The website has its own details.">
      <form onSubmit={(e) => { e.preventDefault(); save(() => setPaper(form)); }}>
        <div className="grid gap-4 sm:grid-cols-2">
          {field("name", "Company name")}{field("code", "Company code")}{field("address", "Address", true)}{field("phones", "Phone numbers")}{field("email", "Email")}{field("website", "Website")}{field("pan", "PAN")}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-4"><button disabled={busy} className={gold}>{busy ? "Saving…" : "Save"}</button>{note && <Message {...note} />}</div>
      </form>
    </Part>
  );
}

function LetterheadPart({ first }: { first: Letterhead }) {
  const { busy, note, save } = useSave();
  const [form, setForm] = useState(first);
  return (
    <Part title="Letterhead" about="For letters, minutes and board papers. Address, phones, email and website are the company details above. The awards are the ones on the website.">
      <form onSubmit={(e) => { e.preventDefault(); save(() => setLetterhead(form)); }} className="space-y-3">
        {([["mark", "The big light g behind the text"], ["awards", "The three awards at the top"]] as const).map(([key, label]) => <label key={key} className="flex items-center gap-3 text-[14px]"><input type="checkbox" checked={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.checked })} className="h-4 w-4 accent-gold" />{label}</label>)}
        <div className="flex flex-wrap items-center gap-4 pt-2"><button disabled={busy} className={gold}>{busy ? "Saving…" : "Save"}</button><a href="/office/pdf/letterhead" target="_blank" className="text-[14px] text-label underline underline-offset-4">Look at it</a>{note && <Message {...note} />}</div>
      </form>
    </Part>
  );
}

function VatPart({ vat, today }: { vat: Vat; today: string }) {
  const { busy, note, setNote, save } = useSave();
  const [start, setStart] = useState<string | null>(null);
  return (
    <Part title="VAT" about={vat.on ? `On from ${day(vat.start)}. Bills with this date or later are tax invoices with 13% VAT. Older bills stay as they were.` : "Off. Griffity Studios is registered for PAN, so bills have no VAT. Turn this on only when your VAT registration is ready."}>
      <Switch on={vat.on} label="VAT" disabled={busy} onClick={() => {
        if (!vat.on) { setNote(null); setStart(start === null ? today : null); }
        else if (confirm("Turn VAT off? New bills will no longer have VAT.")) save(() => setVat({ on: false, start: "" }), "VAT is off.");
      }} />
      {!vat.on && start !== null && (
        <form className="mt-5 flex flex-wrap items-end gap-3" onSubmit={async (e) => { e.preventDefault(); if (await save(() => setVat({ on: true, start }), "VAT is on.")) setStart(null); }}>
          <Label text="First day of your VAT registration"><input required type="date" value={start} onChange={(e) => setStart(e.target.value)} className={input} /></Label>
          <button disabled={busy} className={gold}>Turn VAT on</button><button type="button" onClick={() => setStart(null)} className={plain}>Back</button>
        </form>
      )}
      {note && <div className="mt-4"><Message {...note} /></div>}
    </Part>
  );
}

type Row = { key: string | number; name: string; code: string; active: boolean; head?: number | null };
type Person = { id: number; name: string };
function Codes({ title, about, one, rows, people, onSave }: { /** Only for departments: who can be the head */ people?: Person[]; title: string; about: string; one: string; rows: Row[]; onSave: (key: Row["key"] | null, value: { name: string; code: string; active: boolean; head: number | null }) => Promise<Result> }) {
  const { busy, note, setNote, save } = useSave();
  const [form, setForm] = useState<{ key: Row["key"] | null; name: string; code: string; active: boolean; head: number | null } | null>(null);
  return (
    <Part title={title} about={about}>
      <ul className="divide-y divide-ink/10 border-y border-ink/10">
        {rows.map((r) => <li key={r.key}><button type="button" onClick={() => { setNote(null); setForm({ ...r, head: r.head ?? null }); }} className="group flex w-full items-center gap-4 py-2.5 text-left"><span className="w-[72px] shrink-0 font-semibold text-label">{r.code}</span><span className={`flex-1 group-hover:text-label ${r.active ? "" : "text-soft line-through"}`}>{r.name}{r.head && <span className="text-[13px] text-soft"> · head: {people?.find((p) => p.id === r.head)?.name}</span>}</span><span className="text-[13px] text-soft">{r.active ? "Change" : "Not used"}</span></button></li>)}
      </ul>
      <button type="button" onClick={() => { setNote(null); setForm({ key: null, name: "", code: "", active: true, head: null }); }} className={`${plain} mt-4`}>Add {one}</button>
      {form && (
        <Dialog title={form.key === null ? `Add ${one}` : form.name} onClose={() => { setForm(null); setNote(null); }}>
          <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); if (await save(() => onSave(form.key, form))) setForm(null); }}>
            <Label text="Name"><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={input} /></Label>
            <Label text="Short code"><input required maxLength={8} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className={`${input} max-w-[160px]`} /></Label>
            {people && <Label text="Head of the department"><select value={form.head ?? ""} onChange={(e) => setForm({ ...form, head: e.target.value ? Number(e.target.value) : null })} className={input}><option value="">Nobody yet</option>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Label>}
            {people && <p className="text-[13px] text-soft">The head can approve leave and correct attendance of this department.</p>}
            {form.key !== null && <><p className="text-[13px] text-soft">A new code is only for new numbers. Numbers already made stay the same.</p><label className="flex items-center gap-3 text-[14px]"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="h-4 w-4 accent-gold" />In use</label></>}
            {note?.bad && <Message {...note} />}
            <button disabled={busy} className={gold}>{busy ? "Saving…" : "Save"}</button>
          </form>
        </Dialog>
      )}
    </Part>
  );
}

function Security({ on }: { on: boolean }) {
  const { busy, note, save } = useSave();
  return (
    <Part title="Phone code for everyone" about="When this is on, everyone must set up a phone code before they can use the office. Set up your own first, under My account.">
      <Switch on={on} label="Phone code for everyone" disabled={busy} onClick={() => save(() => setCodeForAll(!on), on ? "The phone code is optional now." : "Everyone needs a phone code now.")} />
      {note && <div className="mt-4"><Message {...note} /></div>}
    </Part>
  );
}

export default function Settings({ banks, senders, bcc, invoices, letterhead, mailbox, paper, vat, codeForAll, departments, types, people, today }: { banks: Bank[]; senders: Sender[]; bcc: string; invoices: string; letterhead: Letterhead; mailbox: { address: string; ready: boolean }; people: Person[]; paper: Paper; vat: Vat; codeForAll: boolean; departments: Department[]; types: ReferenceType[]; today: string }) {
  return (
    <div className="mx-auto max-w-[760px]">
      <h1 className={pageTitle}>Settings</h1>
      <p className="mb-6 mt-1.5 text-soft">For the whole company. Only admins see this page.</p>
      <Company first={paper} />
      <Banks banks={banks} />
      <LetterheadPart first={letterhead} />
      <Senders senders={senders} people={people} bcc={bcc} invoices={invoices} mailbox={mailbox} />
      <VatPart vat={vat} today={today} />
      <Codes title="Departments" one="a department" about="The short code is the second part of a reference number." people={people} rows={departments.map((d) => ({ key: d.id, ...d }))} onSave={(key, value) => setDepartment(key as number | null, value)} />
      <Codes title="Kinds of papers" one="a kind" about="The third part of a reference number, for example DOC." rows={types.map((t) => ({ key: t.code, ...t }))} onSave={(key, value) => setType(key as string | null, value)} />
      <Security on={codeForAll} />
    </div>
  );
}
