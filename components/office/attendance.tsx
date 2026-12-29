"use client";

import Link from "next/link";
import { useState } from "react";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";
import { fixDay } from "@/app/office/actions";
import { box, danger, Dialog, gold, input, Message, plain } from "@/components/admin/ui";
import type { DayRow, MonthOf } from "@/lib/office/team";
import { amount, clock, day, Label, length, useSend } from "./form";

const names = { present: "Worked", leave: "On leave", absent: "Absent", off: "Day off", holiday: "Holiday", none: "" };
const dot = { present: "bg-emerald-500", leave: "bg-gold", absent: "bg-red-500", off: "bg-transparent", holiday: "bg-soft", none: "bg-transparent" };

export function MonthPicker({ ym, latest, query = "" }: { ym: string; latest: string; query?: string }) {
  const move = (by: number) => { const d = new Date(`${ym}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + by); return d.toISOString().slice(0, 7); };
  const arrow = `${plain} px-3`;
  return (
    <div className="flex items-center gap-2.5">
      <Link href={`?m=${move(-1)}${query}`} scroll={false} aria-label="Month before" className={arrow}><LuChevronLeft /></Link>
      <span className="min-w-[136px] text-center font-medium">{new Date(`${ym}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })}</span>
      {ym < latest ? <Link href={`?m=${move(1)}${query}`} scroll={false} aria-label="Month after" className={arrow}><LuChevronRight /></Link> : <span className={`${arrow} opacity-30`} aria-hidden><LuChevronRight /></span>}
    </div>
  );
}

function Totals({ of }: { of: MonthOf }) {
  const t = of.total;
  const items = [["Days worked", t.present], ["From home", t.home], ["Late", t.late], ["Leave", t.leave], ["Absent", t.absent], ["Hours", (t.worked / 60).toFixed(1)]] as const;
  return <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-[12px] border border-ink/10 bg-ink/10 sm:grid-cols-6">{items.map(([label, value]) => <div key={label} className="bg-card px-3 py-3"><dt className="text-[12.5px] text-soft">{label}</dt><dd className="text-[20px] font-light text-label">{value}</dd></div>)}</dl>;
}

export function DayList({ of, today, onPick }: { of: MonthOf; today: string; onPick?: (row: DayRow) => void }) {
  const rows = of.days.filter((d) => d.day <= today || d.state === "leave" || d.state === "holiday").reverse();
  return (
    <ul className="divide-y divide-ink/10">
      {rows.map((d) => {
        const content = (
          <>
            <span className={`w-[92px] shrink-0 tabular-nums ${d.state === "off" ? "text-soft" : ""}`}>{day(d.day, false)}</span>
            <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-0.5">
              <span className={`h-2 w-2 shrink-0 rounded-full ${dot[d.state]}`} aria-hidden />
              {d.came ? <span className="tabular-nums">{clock(d.came)}{d.went ? ` to ${clock(d.went)}` : ""}</span> : <span className={d.state === "absent" ? "text-red-500" : d.state === "off" ? "text-soft" : ""}>{d.state === "leave" ? d.note : d.state === "holiday" ? d.note : names[d.state] || (d.day === today ? "Not in yet" : "Not counted")}</span>}
              <span className="text-[13px] text-soft">{[d.home && "home", d.late && "late", d.came || d.state === "absent" || d.state === "none" ? d.note : ""].filter(Boolean).join(" · ")}</span>
              {d.did && <span className="basis-full whitespace-pre-line pl-[18px] text-[13px] text-soft">{d.did}</span>}
              {d.changed && <span className="basis-full pl-[18px] text-[12.5px] text-soft">Corrected by {d.changed}</span>}
            </span>
            {d.went && <span className="shrink-0 text-[13px] tabular-nums text-soft">{length(d.worked)}</span>}
          </>
        );
        const row = "flex w-full items-center gap-3 py-2.5 text-left text-[14.5px]";
        return <li key={d.day}>{onPick && of.canCorrect && d.day <= today ? <button type="button" onClick={() => onPick(d)} aria-label={`Correct ${day(d.day)}`} className={`${row} hover:text-label`}>{content}</button> : <div className={row}>{content}</div>}</li>;
      })}
    </ul>
  );
}

export function MyMonth({ of, today }: { of: MonthOf; today: string }) {
  return <div className={`${box} p-5 md:p-7`}><Totals of={of} /><div className="mt-4"><DayList of={of} today={today} /></div></div>;
}

export function TeamMonth({ list, today }: { list: MonthOf[]; today: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const [fix, setFix] = useState<{ day: string; came: string; went: string; place: string; reason: string; had: boolean } | null>(null);
  const { busy, error, setError, send } = useSend();
  const of = list.find((m) => m.id === open);
  const cell = "px-3 py-3 text-right tabular-nums";
  const save = (empty: boolean) => send(() => fixDay(of!.id, fix!.day, empty ? { ...fix!, came: "", went: "" } : fix!), () => setFix(null));
  return (
    <>
      <div className={`${box} overflow-x-auto`}>
        <table className="w-full min-w-[640px] text-[14.5px]">
          <thead><tr className="border-b border-ink/10 text-[13px] text-soft"><th className="px-5 py-3 text-left font-medium">Name</th>{["Worked", "Home", "Late", "Leave", "Absent", "Hours"].map((h) => <th key={h} className={`${cell} font-medium`}>{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-ink/10">
            {list.map((m) => (
              <tr key={m.id}>
                <td className="px-5 py-3"><button type="button" onClick={() => setOpen(m.id)} className="text-left font-medium hover:text-label">{m.name}<span className="block text-[13px] font-normal text-soft">{m.department || "No department"}{m.total.open > 0 && ` · ${amount(m.total.open)} without check-out`}</span></button></td>
                <td className={cell}>{m.total.present}</td><td className={cell}>{m.total.home}</td><td className={cell}>{m.total.late}</td><td className={cell}>{m.total.leave}</td><td className={`${cell} ${m.total.absent ? "text-red-500" : ""}`}>{m.total.absent}</td><td className={cell}>{(m.total.worked / 60).toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!list.length && <p className="px-5 py-10 text-center text-soft">Nobody to show.</p>}
      </div>
      {of && (
        <Dialog title={fix ? `${of.name}, ${day(fix.day, false)}` : of.name} onClose={() => { setOpen(null); setFix(null); setError(""); }}>
          {fix ? (
            <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(false); }}>
              <div className="grid grid-cols-2 gap-4"><Label text="Came"><input required type="time" value={fix.came} onChange={(e) => setFix({ ...fix, came: e.target.value })} className={input} /></Label><Label text="Left"><input type="time" value={fix.went} onChange={(e) => setFix({ ...fix, went: e.target.value })} className={input} /></Label></div>
              <Label text="Where"><select value={fix.place} onChange={(e) => setFix({ ...fix, place: e.target.value })} className={input}><option value="office">At the office</option><option value="home">From home</option></select></Label>
              <Label text="Why do you change it?" help="Your name and this reason stay with the day."><input required maxLength={200} value={fix.reason} onChange={(e) => setFix({ ...fix, reason: e.target.value })} placeholder="Forgot to check out" className={input} /></Label>
              {error && <Message bad text={error} />}
              <div className="flex flex-wrap gap-2.5"><button disabled={busy} className={gold}>{busy ? "Saving…" : "Save"}</button><button type="button" onClick={() => { setFix(null); setError(""); }} className={plain}>Back</button>{fix.had && <button type="button" disabled={busy} onClick={() => confirm("Empty this day? They will count as not here.") && save(true)} className={danger}>Empty this day</button>}</div>
            </form>
          ) : <><Totals of={of} /><p className="mt-4"><a href={`/office/pdf/attendance?m=${of.days[0].day.slice(0, 7)}&who=${of.id}`} className="text-[14px] text-label underline underline-offset-4">This month as PDF</a></p>{of.canCorrect && <p className="mt-4 text-[13px] text-soft">Press a day to correct it.</p>}<div className="mt-1"><DayList of={of} today={today} onPick={(d) => setFix({ day: d.day, came: d.came ?? "", went: d.went ?? "", place: d.home ? "home" : "office", reason: "", had: Boolean(d.came) })} /></div></>}
        </Dialog>
      )}
    </>
  );
}
