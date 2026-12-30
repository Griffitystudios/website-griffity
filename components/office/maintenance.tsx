"use client";

import { useState } from "react";
import { setMaintenance } from "@/app/office/actions";
import { box, gold, input, Message, pageTitle, plain } from "@/components/admin/ui";
import type { Maintenance as State } from "@/lib/maintenance";
import { Label, Tick, useSend } from "./form";

/** The switch that closes the website for visitors */
export default function Maintenance({ state, closed, opens, today }: { state: State; closed: boolean; opens: string; today: string }) {
  const { busy, error, send } = useSend();
  const [day, setDay] = useState(closed ? state.until.slice(0, 10) : "");
  const [time, setTime] = useState(closed ? state.until.slice(11) : "");
  const [auto, setAuto] = useState(closed && state.auto);
  const until = day && time ? `${day}T${time}` : "";
  const half = Boolean(day) !== Boolean(time);
  const save = (on: boolean) => send(() => setMaintenance({ on, until: on ? until : "", auto: on && Boolean(until) && auto }));
  const same = until === state.until && (auto && Boolean(until)) === state.auto;
  return (
    <div className="mx-auto max-w-[760px]">
      <h1 className={pageTitle}>Maintenance</h1>
      <p className="mt-1.5 max-w-[620px] text-soft">Closes the website for visitors while you change something. They see a page that says you are back soon.</p>
      <section aria-label="Now" className={`${box} mt-6 px-5 py-5 md:px-7 ${closed ? "border-gold" : ""}`}>
        <p className="flex items-center gap-3 text-[19px] font-semibold"><span aria-hidden className={`h-3 w-3 rounded-full ${closed ? "bg-gold" : "bg-[#3f9d63]"}`} />{closed ? "The website is closed" : "The website is open"}</p>
        <p className="mt-1 text-[14px] text-soft">{closed ? `Closed by ${state.by}. ${opens ? `Visitors read that it opens again ${opens}.` : "Visitors read that it opens again soon."} ${state.auto && opens ? "It opens by itself then." : "It stays closed until you open it."}` : "Everyone can see it."}</p>
        {closed && <button type="button" disabled={busy} onClick={() => save(false)} className={`${gold} mt-4`}>{busy ? "Saving…" : "Open the website"}</button>}
      </section>
      <form onSubmit={(e) => { e.preventDefault(); if (closed || confirm("Close the website for all visitors now?")) save(true); }} className={`${box} mt-3 px-5 py-5 md:px-7`}>
        <h2 className="font-semibold">{closed ? "Change the time" : "Close it"}</h2>
        <p className="mb-4 mt-0.5 text-[14px] text-soft">When does it open again? In Nepal time. Leave both empty if you do not know; visitors then read “soon”.</p>
        <div className="grid grid-cols-2 gap-3 sm:max-w-[420px]">
          <Label text="Day"><input type="date" min={today} value={day} onChange={(e) => setDay(e.target.value)} className={input} /></Label>
          <Label text="Time"><input type="time" value={time} onChange={(e) => { setTime(e.target.value); if (e.target.value && !day) setDay(today); }} className={input} /></Label>
        </div>
        {until && <div className="mt-4"><Tick text="Open the website by itself at this time" checked={auto} onChange={setAuto} /></div>}
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <button disabled={busy || half || (closed && same)} className={closed ? plain : gold}>{busy ? "Saving…" : closed ? "Save the time" : "Close the website"}</button>
          <a href="/maintenance" target="_blank" className="text-[14px] text-soft hover:text-label">See the page</a>
          {half && <span className="text-[14px] text-soft">Fill in the day and the time.</span>}
          {error && <Message bad text={error} />}
        </div>
      </form>
      <div className="mt-6 max-w-[620px] text-[14px] text-soft">
        <p className="font-medium text-ink">What stays open</p>
        <p className="mt-1">The office, the client portal, QR codes on papers, and links in emails you sent. Super admins who are signed in still see the whole website, with a gold line at the bottom.</p>
      </div>
    </div>
  );
}
