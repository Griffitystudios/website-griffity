"use client";

import { useState } from "react";
import { addHoliday, dropHoliday, setHours, setKind } from "@/app/office/actions";
import { box, Dialog, gold, input, Message, pageTitle, plain } from "@/components/admin/ui";
import type { Hours } from "@/lib/office/settings";
import type { Holiday, Kind } from "@/lib/office/team";
import { day, Label, Tick, useSend } from "./form";

const week = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const Part = ({ title, about, children }: { title: string; about: string; children: React.ReactNode }) => <section className={`${box} mb-5 p-5 md:p-7`}><h2 className="text-[18px] font-semibold">{title}</h2><p className="mb-5 mt-1 text-[14px] text-soft">{about}</p>{children}</section>;

function OfficeHours({ first }: { first: Hours }) {
  const [form, setForm] = useState(first);
  const [saved, setSaved] = useState(false);
  const { busy, error, send } = useSend();
  const set = (change: Partial<Hours>) => { setForm({ ...form, ...change }); setSaved(false); };
  return (
    <Part title="Office hours" about="Someone who misses a working day without leave counts as absent.">
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); send(() => setHours(form), () => setSaved(true)); }}>
        <div className="grid gap-4 sm:grid-cols-2"><Label text="Opens"><input required type="time" value={form.start} onChange={(e) => set({ start: e.target.value })} className={input} /></Label><Label text="Closes"><input required type="time" value={form.end} onChange={(e) => set({ end: e.target.value })} className={input} /></Label></div>
        <fieldset><legend className="mb-2 text-[14px] font-medium">Working days</legend><div className="flex flex-wrap gap-x-5 gap-y-2.5">{week.map((name, d) => <Tick key={d} text={name} checked={form.weekdays.includes(d)} onChange={(on) => set({ weekdays: on ? [...form.weekdays, d] : form.weekdays.filter((x) => x !== d) })} />)}</div></fieldset>
        <div className="grid gap-4 sm:grid-cols-2"><Label text="Late after how many minutes?"><input required type="number" min={0} max={180} value={form.late} onChange={(e) => set({ late: Number(e.target.value) })} className={input} /></Label><Label text="Count attendance from" help="Nobody is absent before this day."><input required type="date" value={form.since} onChange={(e) => set({ since: e.target.value })} className={input} /></Label></div>
        <div className="flex flex-wrap items-center gap-4"><button disabled={busy} className={gold}>{busy ? "Saving…" : "Save"}</button>{error ? <Message bad text={error} /> : saved && <Message text="Saved." />}</div>
      </form>
    </Part>
  );
}

function Kinds({ list }: { list: Kind[] }) {
  const [form, setForm] = useState<{ id: number | null; name: string; days: string; paid: boolean; home: boolean; active: boolean } | null>(null);
  const { busy, error, setError, send } = useSend();
  return (
    <Part title="Kinds of leave" about="Days a year for everyone. You can give one person a different number under Staff.">
      <ul className="divide-y divide-ink/10 border-y border-ink/10">{list.map((k) => <li key={k.id}><button type="button" onClick={() => { setError(""); setForm({ ...k, days: k.days === null ? "" : String(k.days) }); }} className="group flex w-full items-center justify-between gap-4 py-2.5 text-left"><span className={`group-hover:text-label ${k.active ? "" : "text-soft line-through"}`}>{k.name}{!k.paid && <span className="text-[13px] text-soft"> · not paid</span>}</span><span className="text-[14px] text-soft">{!k.active ? "Not used" : k.days === null ? "No limit" : `${k.days} days`}</span></button></li>)}</ul>
      <button type="button" onClick={() => { setError(""); setForm({ id: null, name: "", days: "", paid: true, home: false, active: true }); }} className={`${plain} mt-4`}>Add a kind</button>
      {form && (
        <Dialog title={form.id === null ? "Add a kind of leave" : form.name} onClose={() => setForm(null)}>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); send(() => setKind(form.id, form), () => setForm(null)); }}>
            <Label text="Name"><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={input} /></Label>
            <Label text="Days a year" help="Leave empty for no limit."><input inputMode="decimal" value={form.days} onChange={(e) => setForm({ ...form, days: e.target.value })} className={`${input} !w-[120px]`} /></Label>
            <Tick text="Paid" checked={form.paid} onChange={(paid) => setForm({ ...form, paid })} />
            <Tick text="The person still works, from home" checked={form.home} onChange={(home) => setForm({ ...form, home })} />
            {form.id !== null && <Tick text="In use" checked={form.active} onChange={(active) => setForm({ ...form, active })} />}
            {error && <Message bad text={error} />}
            <button disabled={busy} className={gold}>{busy ? "Saving…" : "Save"}</button>
          </form>
        </Dialog>
      )}
    </Part>
  );
}

function Holidays({ list, today }: { list: Holiday[]; today: string }) {
  const empty = { first: "", last: "", name: "" };
  const [form, setForm] = useState(empty);
  const { busy, error, send } = useSend();
  const coming = list.filter((h) => h.day.slice(0, 4) >= today.slice(0, 4));
  return (
    <Part title="Holidays" about="Days when the office is closed. They are not taken from anyone's leave.">
      {coming.length > 0 && <ul className="mb-5 divide-y divide-ink/10 border-y border-ink/10">{coming.map((h) => <li key={h.day} className="flex items-center justify-between gap-4 py-2.5"><span><span className="inline-block w-[150px] tabular-nums text-soft">{day(h.day)}</span> {h.name}</span><button type="button" disabled={busy} onClick={() => confirm(`Remove ${h.name}?`) && send(() => dropHoliday(h.day))} aria-label={`Remove ${h.name}, ${day(h.day)}`} className="text-[14px] text-soft hover:text-red-500">Remove</button></li>)}</ul>}
      <form className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_1.4fr_auto]" onSubmit={(e) => { e.preventDefault(); send(() => addHoliday(form.first, form.last, form.name), () => setForm(empty)); }}>
        <Label text="Day"><input required type="date" value={form.first} onChange={(e) => setForm({ ...form, first: e.target.value })} className={input} /></Label>
        <Label text="Last day (optional)"><input type="date" min={form.first} value={form.last} onChange={(e) => setForm({ ...form, last: e.target.value })} className={input} /></Label>
        <Label text="Name"><input required maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Dashain" className={input} /></Label>
        <button disabled={busy} className={`${gold} py-[13px]`}>Add</button>
      </form>
      {error && <div className="mt-3"><Message bad text={error} /></div>}
    </Part>
  );
}

export default function Rules({ hours, kinds, holidays, today, children }: { hours: Hours; kinds: Kind[]; holidays: Holiday[]; today: string; children?: React.ReactNode }) {
  return <div className="mx-auto max-w-[760px]"><h1 className={pageTitle}>Work rules</h1><p className="mb-6 mt-1.5 text-soft">For attendance and leave of the whole company.</p><OfficeHours first={hours} />{children}<Kinds list={kinds} /><Holidays list={holidays} today={today} /></div>;
}
