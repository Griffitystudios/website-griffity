"use client";

import { useState } from "react";
import { festivalDateRight, festivalDates, festivalMode, festivalStarted, festivalYear } from "@/app/office/actions";
import FestivalIcon from "@/components/festivals/icon";
import { box, Dialog, gold, input, Message, pageTitle, plain } from "@/components/admin/ui";
import type { FestivalKey, Mode, Now, Showing, YearKey } from "@/lib/festivals/dates";
import type { Icon } from "@/lib/festivals/show";
import { day, Label, span, useSend } from "./form";

type Item = { key: FestivalKey; name: string; mode: Mode; until: string; icon: Icon; next: Showing[] };
type Year = { key: YearKey; name: string; auto: string; shown: string };
type Props = { years: Year[]; now: Now; soon: { name: string; from: string } | null; today: string; started: number; change: boolean; check: Showing[]; ends: number | null; list: Item[] };
const choices = [["auto", "Automatic"], ["on", "On"], ["off", "Off"]] as const;

export default function Festivals({ now, soon, today, started, years, change, check, ends, list }: Props) {
  const { busy, error, send } = useSend();
  const [turnOn, setTurnOn] = useState<Item | null>(null);
  const [dates, setDates] = useState<FestivalKey | null>(null);
  const open = list.find((f) => f.key === dates);
  const status = (f: Item) => (f.mode === "on" ? (f.until ? `On until ${day(f.until)}` : "On until you turn it off") : f.mode === "off" ? "Never shows" : f.next[0] ? `${f.next[0].name === f.name ? "" : `${f.next[0].name}, `}${span(f.next[0].from, f.next[0].to)}` : "No date filled in");
  return (
    <div className="mx-auto max-w-[1100px]">
      <h1 className={pageTitle}>Festivals</h1>
      <p className="mt-1.5 max-w-[680px] text-soft">Small drawings on every page of the website and over the check-in box. Automatic turns each one on and off by itself, in Nepal time. Touch a drawing to see it move.</p>
      <section aria-label="Now" className={`${box} mt-6 px-5 py-4 md:px-7`}>
        <p className="text-[17px] font-semibold">{now ? `${now.name} is on now` : "Nothing is on today"}</p>
        <p className="mt-0.5 text-[14px] text-soft">{now && `${now.manual ? "Turned on by hand" : "Automatic"}${now.to ? `, until ${day(now.to)}` : ", until you turn it off"}. `}{soon && `Next: ${soon.name}, from ${day(soon.from)}.`}</p>
      </section>
      <section aria-label="Years" className={`${box} mt-3 px-5 py-4 md:px-7`}>
        <h2 className="font-semibold">Years on the new year drawings</h2>
        <p className="mt-0.5 max-w-[680px] text-[14px] text-soft">They count on by themselves every 1 July. If you write another year, it stays until then. The wish on the homepage changes with it.</p>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">{years.map((y) => <YearBox key={y.key + y.shown} year={y} change={change} />)}</div>
      </section>
      {change && check.length > 0 && (
        <section aria-label="Dates to check" className={`${box} mt-3 px-5 py-4 md:px-7`}>
          <h2 className="font-semibold">Please compare with the patro</h2>
          <p className="mt-0.5 text-[14px] text-soft">These follow the moon or the Nepali calendar, so the official date can be a day different.</p>
          <ul className="mt-3 divide-y divide-ink/10">
            {check.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3 last:pb-0">
                <span><span className="font-medium">{s.name}</span> <span className="text-soft">is on {span(s.day, s.last)}</span></span>
                <span className="flex gap-2.5"><button type="button" disabled={busy} onClick={() => send(() => festivalDateRight(s.id))} className={plain}>It is right</button><button type="button" onClick={() => setDates(s.key)} className={plain}>Change it</button></span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {ends && <p className={`${box} mt-3 px-5 py-4 md:px-7`}>Dates that follow the moon are filled in until the end of {ends}. Ask your developer to add the next years. Until then you can turn those festivals on by hand.</p>}
      {error && <div className="mt-3"><Message bad text={error} /></div>}
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((f) => (
          <li key={f.key} className={`${box} flex flex-col overflow-hidden ${f.mode === "off" ? "[&_.festival]:opacity-40" : ""}`}>
            <div className="px-6 pt-3"><FestivalIcon icon={f.icon} className="relative mx-auto max-w-[250px]" /></div>
            <div className="relative flex flex-1 flex-col border-t border-ink/10 px-5 py-4">
              <h2 className="font-semibold">{f.name}{now?.key === f.key && <span className="ml-2 text-[13px] font-normal text-label">On now</span>}</h2>
              <p className="mb-4 mt-0.5 text-[14px] text-soft">{status(f)}</p>
              <div role="radiogroup" aria-label={f.name} className="mt-auto grid grid-cols-3 rounded-[10px] border border-ink/20 p-1">
                {choices.map(([mode, label]) => (
                  <button key={mode} type="button" role="radio" aria-checked={f.mode === mode} disabled={busy || !change} onClick={() => (mode === "on" ? setTurnOn(f) : mode !== f.mode && send(() => festivalMode(f.key, mode, "")))} className={`rounded-[7px] py-1.5 text-[14px] transition-colors disabled:cursor-not-allowed ${f.mode === mode ? "bg-gold font-medium text-navy" : "text-soft hover:text-ink"}`}>{label}</button>
                ))}
              </div>
              <div className="mt-3 flex gap-5 text-[14px] text-soft">
                <a href={`/office/festivals/${f.key}`} className="hover:text-label">Preview</a>
                {change && <button type="button" onClick={() => setDates(f.key)} className="hover:text-label">Dates</button>}
              </div>
            </div>
          </li>
        ))}
      </ul>
      {turnOn && <TurnOn item={turnOn} today={today} onClose={() => setTurnOn(null)} />}
      {open && <Dialog title={`${open.name} dates`} onClose={() => setDates(null)}>
        {open.key === "anniversary" && <Started year={started} />}
        <p className="mb-4 text-[14px] text-soft">When it shows while it is on Automatic.</p>
        <div className="grid gap-6">{open.next.map((s) => <Days key={`${s.id}${s.from}${s.to}`} showing={s} />)}{!open.next.length && <p>No date is filled in. You can still turn it on by hand.</p>}</div>
      </Dialog>}
    </div>
  );
}

function TurnOn({ item, today, onClose }: { item: Item; today: string; onClose: () => void }) {
  const { busy, error, send } = useSend();
  const [until, setUntil] = useState(item.until);
  return (
    <Dialog title={`Turn on ${item.name}`} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); send(() => festivalMode(item.key, "on", until), onClose); }}>
        <Label text="Show until" help="After this day it is automatic again. Leave it empty to keep it on until you turn it off."><input type="date" min={today} value={until} onChange={(e) => setUntil(e.target.value)} className={input} /></Label>
        <p className="mt-4 text-[14px] text-soft">It shows to visitors right away, instead of any other festival.</p>
        <div className="mt-5 flex flex-wrap items-center gap-4"><button disabled={busy} className={gold}>{busy ? "Saving…" : "Turn it on"}</button>{error && <Message bad text={error} />}</div>
      </form>
    </Dialog>
  );
}

function YearBox({ year: y, change }: { year: Year; change: boolean }) {
  const { busy, error, send } = useSend();
  const [value, setValue] = useState(y.shown);
  const own = y.shown !== y.auto;
  return (
    <form onSubmit={(e) => { e.preventDefault(); send(() => festivalYear(y.key, value)); }}>
      <label className="block text-[14px] font-medium"><span className="mb-1.5 block">{y.name}</span>
        <span className="flex gap-2.5"><input inputMode="numeric" maxLength={4} required disabled={!change} value={value} onChange={(e) => setValue(e.target.value)} className={`${input} max-w-[130px] text-[18px] tabular-nums`} />{change && <button disabled={busy || value.trim() === y.shown} className={plain}>Save</button>}</span>
      </label>
      <p className="mt-1.5 text-[13px] text-soft">{own ? <>Written by hand. {change && <button type="button" disabled={busy} onClick={() => send(() => festivalYear(y.key, ""))} className="text-label underline underline-offset-4">Back to {y.auto}</button>}</> : "Automatic"}</p>
      {error && <div className="mt-2"><Message bad text={error} /></div>}
    </form>
  );
}

/** For the number on the cake */
function Started({ year }: { year: number }) {
  const { busy, error, send } = useSend();
  const [value, setValue] = useState(String(year));
  return (
    <form onSubmit={(e) => { e.preventDefault(); send(() => festivalStarted(value)); }} className="mb-6 border-b border-ink/10 pb-6">
      <Label text="Griffity started in" help="The number on the cake is counted from this year."><input inputMode="numeric" maxLength={4} required value={value} onChange={(e) => setValue(e.target.value)} className={input} /></Label>
      <div className="mt-3 flex flex-wrap items-center gap-3"><button disabled={busy || value === String(year)} className={plain}>Save</button>{error && <Message bad text={error} />}</div>
    </form>
  );
}

function Days({ showing: s }: { showing: Showing }) {
  const { busy, error, send } = useSend();
  const [from, setFrom] = useState(s.from);
  const [to, setTo] = useState(s.to);
  return (
    <form onSubmit={(e) => { e.preventDefault(); send(() => festivalDates(s.id, { from, to })); }}>
      <p className="mb-2.5 font-medium">{s.name} <span className="font-normal text-soft">{span(s.day, s.last)}{s.changed && ", changed"}</span></p>
      <div className="grid grid-cols-2 gap-3"><Label text="First day"><input type="date" required value={from} onChange={(e) => setFrom(e.target.value)} className={input} /></Label><Label text="Last day"><input type="date" required value={to} onChange={(e) => setTo(e.target.value)} className={input} /></Label></div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button disabled={busy || (from === s.from && to === s.to)} className={plain}>Save</button>
        {s.changed && <button type="button" disabled={busy} onClick={() => send(() => festivalDates(s.id, null))} className="text-[14px] text-soft hover:text-label">Back to the filled-in dates</button>}
        {error && <Message bad text={error} />}
      </div>
    </form>
  );
}
