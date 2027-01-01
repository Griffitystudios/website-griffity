"use client";

import { useState } from "react";
import { setStaff } from "@/app/office/actions";
import { box, Dialog, gold, input, Message, pageTitle } from "@/components/admin/ui";
import type { StaffRow } from "@/lib/office/team";
import { day, Label, Tick, useSend } from "./form";

const months = Array.from({ length: 12 }, (_, m) => new Date(Date.UTC(2028, m, 1)).toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" }));

export default function StaffList({ list, kinds, admin }: { list: StaffRow[]; kinds: string[]; admin: boolean }) {
  const [open, setOpen] = useState<StaffRow | null>(null);
  const [days, setDays] = useState<Record<number, string>>({});
  const [bday, setBday] = useState(["", ""]);
  const { busy, error, setError, send } = useSend();
  const show = (s: StaffRow) => { setBday(s.birthday ? s.birthday.split("-") : ["", ""]); setOpen({ ...s }); setDays(Object.fromEntries(s.balances.map((b) => [b.id, s.own[b.id] === undefined ? "" : String(s.own[b.id])]))); setError(""); };
  const field = (key: "position" | "phone" | "emergency", label: string, place?: string) => <Label text={label}><input value={open![key]} placeholder={place} onChange={(e) => setOpen({ ...open!, [key]: e.target.value })} className={input} /></Label>;
  const line = (label: string, value: string) => value && <p><span className="block text-[13px] text-soft">{label}</span>{value}</p>;
  return (
    <div className="mx-auto max-w-[1000px]">
      <h1 className={pageTitle}>Staff</h1>
      <p className="mb-6 mt-1.5 text-soft">Work details of everyone.{admin && " Invite people and choose their department under People."}</p>
      <ul className={`${box} divide-y divide-ink/10 overflow-hidden`}>
        {list.map((s) => <li key={s.id}><button type="button" onClick={() => show(s)} className="group grid w-full gap-x-6 gap-y-0.5 px-5 py-3.5 text-left sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_150px] sm:items-center"><span className="font-medium group-hover:text-label">{s.name}<span className="block text-[13px] font-normal text-soft">{s.position || "No position yet"}</span></span><span className="text-[14px]">{s.departmentName || "No department"}{s.head && <span className="text-label"> · head</span>}</span><span className="text-[13px] text-soft sm:text-right">{s.kind}</span></button></li>)}
      </ul>
      {open && (
        <Dialog title={open.name} onClose={() => setOpen(null)}>
          {open.canChange ? (
            <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (Boolean(bday[0]) !== Boolean(bday[1])) return setError("Choose the day and the month of the birthday."); send(() => setStaff(open.id, { ...open, days, birthday: bday[0] ? bday.join("-") : "" }), () => setOpen(null)); }}>
              {field("position", "Position", "Graphic designer")}
              <div className="grid gap-4 sm:grid-cols-2">
                <Label text="Kind of work"><select value={open.kind} onChange={(e) => setOpen({ ...open, kind: e.target.value })} className={input}>{kinds.map((k) => <option key={k}>{k}</option>)}</select></Label>
                <Label text="First day of work"><input type="date" value={open.joined} onChange={(e) => setOpen({ ...open, joined: e.target.value })} className={input} /></Label>
                <Label text="Last day of work" help="Only when someone leaves."><input type="date" value={open.left} onChange={(e) => setOpen({ ...open, left: e.target.value })} className={input} /></Label>
                <fieldset><legend className="mb-1.5 text-[14px] font-medium">Birthday</legend><div className="grid grid-cols-[84px_1fr] gap-2"><select aria-label="Day" value={bday[1]} onChange={(e) => setBday([bday[0], e.target.value])} className={input}><option value="">Day</option>{Array.from({ length: 31 }, (_, n) => String(n + 1).padStart(2, "0")).map((n) => <option key={n} value={n}>{Number(n)}</option>)}</select><select aria-label="Month" value={bday[0]} onChange={(e) => setBday([e.target.value, bday[1]])} className={input}><option value="">Month</option>{months.map((n, m) => <option key={n} value={String(m + 1).padStart(2, "0")}>{n}</option>)}</select></div><span className="mt-1.5 block text-[13px] text-soft">No year needed. Amber brings a cake to the start page.</span></fieldset>
                {field("phone", "Phone")}{field("emergency", "Emergency contact", "Name and phone")}
              </div>
              <Tick text="Checks in and out" checked={open.checksIn} onChange={(checksIn) => setOpen({ ...open, checksIn })} />
              {open.balances.length > 0 && (
                <fieldset className="border-t border-ink/10 pt-4"><legend className="sr-only">Leave</legend>
                  <h3 className="font-medium">Leave days a year</h3><p className="mb-3 text-[13px] text-soft">Leave empty to use the number from Work rules.</p>
                  <div className="space-y-2">{open.balances.map((b) => <label key={b.id} className="flex items-center justify-between gap-4 text-[14px]"><span>{b.name}<span className="block text-[13px] text-soft">{b.used} used{b.waiting > 0 && `, ${b.waiting} waiting`}</span></span><input inputMode="decimal" value={days[b.id] ?? ""} onChange={(e) => setDays({ ...days, [b.id]: e.target.value })} placeholder="Same" className={`${input} !w-[96px] py-1.5`} /></label>)}</div>
                </fieldset>
              )}
              {error && <Message bad text={error} />}
              <button disabled={busy} className={gold}>{busy ? "Saving…" : "Save"}</button>
            </form>
          ) : <div className="space-y-3">{line("Position", open.position)}{line("Department", open.departmentName)}{line("Kind of work", open.kind)}{line("Email", open.email)}{line("Phone", open.phone)}{line("Emergency contact", open.emergency)}{line("First day of work", open.joined && day(open.joined))}{open.balances.map((b) => <p key={b.id}><span className="block text-[13px] text-soft">{b.name}</span>{b.used} used{b.days !== null && ` of ${b.days}`}</p>)}</div>}
        </Dialog>
      )}
    </div>
  );
}
