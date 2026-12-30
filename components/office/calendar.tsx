"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LuCalendarDays, LuFlag, LuPartyPopper, LuSquareCheckBig, LuUserX, LuUsers } from "react-icons/lu";
import { startPaper, answerInvitation, disconnectGoogle, dropMeeting, saveDecided, saveMeetingRecord } from "@/app/office/actions";
import { box, danger, Dialog, gold, input, Message, pageTitle, plain } from "@/components/admin/ui";
import type { Entry, Meeting, MeetingInput } from "@/lib/office/calendar";
import { clock, day as dayName, Label, monthName, Tick, useSend } from "./form";
import type { Person } from "./projects";

const icons = { meeting: LuUsers, task: LuSquareCheckBig, step: LuFlag, away: LuUserX, holiday: LuPartyPopper, google: LuCalendarDays };
const names = { meeting: "Meeting", task: "Task", step: "Project date", away: "Away", holiday: "Holiday", google: "Your Google Calendar" };
type Open = (e: Entry) => void;

export function EntryLine({ entry: e, onOpen }: { entry: Entry; onOpen?: Open }) {
  const Icon = icons[e.kind];
  const inside = (
    <>
      <Icon title={names[e.kind]} className={`mt-1 h-4 w-4 shrink-0 ${e.late ? "text-red-500" : e.kind === "meeting" || e.kind === "step" ? "text-label" : "text-soft"}`} />
      <span className="min-w-0 flex-1"><span className="block font-medium [overflow-wrap:anywhere]">{e.title}</span>{(e.more || e.late) && <span className="block text-[13px] text-soft [overflow-wrap:anywhere]">{e.late && <span className="text-red-500">Late{e.more && " · "}</span>}{e.more}</span>}</span>
      {e.start && <span className="shrink-0 text-[13.5px] tabular-nums text-soft">{clock(e.start)}{e.finish && <span className="hidden sm:inline"> to {clock(e.finish)}</span>}</span>}
    </>
  );
  const look = "flex w-full items-start gap-3 px-5 py-3 text-left";
  if (e.href.startsWith("meeting:")) return onOpen ? <button type="button" onClick={() => onOpen(e)} className={`${look} hover:text-label`}>{inside}</button> : <Link href={`/office/calendar?m=${e.day.slice(0, 7)}&meeting=${e.href.slice(8)}`} className={`${look} hover:text-label`}>{inside}</Link>;
  if (e.href.startsWith("https://")) return <a href={e.href} target="_blank" rel="noreferrer" className={`${look} hover:text-label`}>{inside}</a>;
  return e.href ? <Link href={e.href} className={`${look} hover:text-label`}>{inside}</Link> : <div className={look}>{inside}</div>;
}

const messages: Record<string, [string, boolean]> = {
  connected: ["Your Google Calendar is connected. Your office meetings and tasks are now in it.", false],
  stopped: ["Google Calendar was not connected.", false],
  boxes: ["Google Calendar was not connected. Tick both boxes about your calendar on the Google page.", true],
  again: ["Connecting did not work. Please try again.", true],
};

export default function Calendar({ ym, first, today, entries, meetings, open, people, projects, departments, me, everyone, seesAll, google, said }: { ym: string; first: string; today: string; entries: Entry[]; meetings: Meeting[]; open: Meeting | null; people: Person[]; projects: Person[]; departments: Person[]; me: number; everyone: boolean; seesAll: boolean; google: { ready: boolean; email: string; problem: string } | null; said: string }) {
  const router = useRouter();
  const [meeting, setMeeting] = useState<Meeting | null>(open);
  const [adding, setAdding] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [old, setOld] = useState(false);
  const { busy, error, send } = useSend();
  const add = (n: number) => { const [y, m] = ym.split("-").map(Number); return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7); };
  const url = (m: string, all = everyone) => `/office/calendar?m=${m}${all ? "&all=1" : ""}`;
  const days = Array.from({ length: 42 }, (_, i) => new Date(Date.parse(`${first}T00:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10));
  const weeks = days[35].startsWith(ym) ? 6 : days[28].startsWith(ym) ? 5 : 4;
  const by = Map.groupBy(entries, (e) => e.day);
  const show: Open = (e) => { const m = meetings.find((x) => x.id === Number(e.href.slice(8))); if (m) { setPicked(null); setMeeting(m); } };
  const inMonth = days.filter((d) => d.startsWith(ym) && by.has(d));
  const past = ym === today.slice(0, 7) ? inMonth.filter((d) => d < today) : [];
  return (
    <div className="mx-auto max-w-[1200px]">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <h1 className={pageTitle}>{monthName(ym)}</h1>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link href={url(add(-1))} aria-label="Month before" className={plain}>←</Link>
          {ym !== today.slice(0, 7) && <Link href={url(today.slice(0, 7))} className={plain}>Today</Link>}
          <Link href={url(add(1))} aria-label="Next month" className={plain}>→</Link>
          <button type="button" onClick={() => setAdding(ym === today.slice(0, 7) ? today : `${ym}-01`)} className={gold}>New meeting</button>
        </div>
      </div>
      {messages[said] && <div className="mb-4"><Message text={messages[said][0]} bad={messages[said][1]} /></div>}
      {seesAll && <div className="mb-4"><Tick text="Show meetings and project dates of everyone" checked={everyone} onChange={(on) => router.push(url(ym, on))} /></div>}

      <div className={`${box} hidden overflow-hidden md:block`}>
        <div className="grid grid-cols-7 border-b border-ink/10 text-[13px] text-soft">{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => <span key={d} className="px-3 py-2">{d}</span>)}</div>
        <div className="grid grid-cols-7">
          {days.slice(0, weeks * 7).map((d, i) => {
            const list = by.get(d) ?? [];
            const closed = list.some((e) => e.kind === "holiday");
            return (
              <div key={d} className={`min-h-[118px] min-w-0 p-1.5 ${i % 7 ? "border-l border-ink/10" : ""} ${i > 6 ? "border-t border-ink/10" : ""} ${d.startsWith(ym) ? "" : "opacity-40"} ${closed ? "bg-ink/[0.04]" : ""}`}>
                <button type="button" onClick={() => setPicked(d)} aria-label={`${dayName(d)}, ${list.length} things`} className={`mb-1 flex h-7 min-w-7 items-center justify-center rounded-full px-1.5 text-[13px] hover:bg-ink/10 ${d === today ? "bg-gold font-semibold text-navy hover:bg-gold" : ""}`}>{Number(d.slice(8))}</button>
                {list.slice(0, list.length > 4 ? 3 : 4).map((e) => {
                  const Icon = icons[e.kind];
                  const look = `flex w-full items-center gap-1.5 truncate rounded-[6px] px-1.5 py-[3px] text-left text-[12.5px] leading-tight ${e.kind === "meeting" ? "bg-gold/15 font-medium" : ""} ${e.late ? "text-red-500" : e.kind === "away" || e.kind === "google" ? "text-soft" : ""}`;
                  const text = <><Icon aria-hidden className="h-3 w-3 shrink-0" /><span className="truncate">{e.start && <span className="tabular-nums">{e.start} </span>}{e.title}</span></>;
                  return e.href.startsWith("meeting:") ? <button key={e.key} type="button" title={e.title} onClick={() => show(e)} className={`${look} hover:bg-gold/25`}>{text}</button> : e.href && !e.href.startsWith("https://") ? <Link key={e.key} href={e.href} title={e.title} className={`${look} hover:bg-ink/10`}>{text}</Link> : <button key={e.key} type="button" title={e.title} onClick={() => setPicked(d)} className={`${look} hover:bg-ink/10`}>{text}</button>;
                })}
                {list.length > 4 && <button type="button" onClick={() => setPicked(d)} className="px-1.5 text-[12.5px] text-soft hover:text-label">+{list.length - 3} more</button>}
              </div>
            );
          })}
        </div>
      </div>

      <div className="space-y-4 md:hidden">
        {past.length > 0 && <button type="button" onClick={() => setOld(!old)} className={plain}>{old ? "Hide earlier days" : "Show earlier days"}</button>}
        {inMonth.filter((d) => old || !past.includes(d)).map((d) => <section key={d}><h2 className={`mb-1.5 text-[14px] font-semibold ${d === today ? "text-label" : ""}`}>{d === today ? `Today, ${dayName(d, false)}` : dayName(d, false)}</h2><div className={`${box} divide-y divide-ink/10`}>{by.get(d)!.map((e) => <EntryLine key={e.key} entry={e} onOpen={show} />)}</div></section>)}
        {inMonth.length === past.length && <p className={`${box} px-5 py-8 text-center text-soft`}>Nothing more this month.</p>}
      </div>

      {google && (google.ready || google.email) && (
        <section className={`${box} mt-6 flex flex-wrap items-center justify-between gap-4 p-5`}>
          <div className="min-w-0"><h2 className="font-semibold">Google Calendar</h2><p className="mt-0.5 max-w-[640px] text-[14px] text-soft">{google.problem ? "Google asks you to connect again." : google.email ? <>Connected to {google.email}. Your office meetings and tasks go there by themselves, and only you can see your Google events here.</> : "Get your office meetings and tasks in your own Google Calendar, and see your Google events here. Only you can see them."}</p>{error && <Message bad text={error} />}</div>
          <div className="flex flex-wrap gap-2.5">{(!google.email || google.problem) && google.ready && <a href="/office/google/connect" className={google.problem ? gold : plain}>{google.problem ? "Connect again" : "Connect Google Calendar"}</a>}{google.email && <button type="button" disabled={busy} onClick={() => confirm("Disconnect? The “Griffity office” calendar is removed from your Google Calendar.") && send(disconnectGoogle)} className={plain}>Disconnect</button>}</div>
        </section>
      )}

      {picked && <Dialog title={dayName(picked)} onClose={() => setPicked(null)}><div className="-mx-5 divide-y divide-ink/10">{(by.get(picked) ?? []).map((e) => <EntryLine key={e.key} entry={e} onOpen={show} />)}{!by.has(picked) && <p className="px-5 py-4 text-soft">Nothing on this day.</p>}</div><button type="button" onClick={() => { setAdding(picked); setPicked(null); }} className={`${plain} mt-4`}>New meeting on this day</button></Dialog>}
      {adding && <MeetingForm day={adding} people={people} projects={projects} departments={departments} me={me} onClose={() => setAdding(null)} />}
      {meeting && <MeetingView meeting={meeting} people={people} projects={projects} departments={departments} me={me} onClose={() => { setMeeting(null); if (open) router.replace(url(ym), { scroll: false }); }} />}
    </div>
  );
}

function MeetingView({ meeting: m, people, projects, departments, me, onClose }: { meeting: Meeting; people: Person[]; projects: Person[]; departments: Person[]; me: number; onClose: () => void }) {
  const [editing, setEditing] = useState(false);
  const router = useRouter();
  const [decided, setDecided] = useState(m.decided);
  const { busy, error, send } = useSend();
  if (editing) return <MeetingForm meeting={m} day={m.day} people={people} projects={projects} departments={departments} me={me} onClose={onClose} />;
  const mine = m.people.find((p) => p.id === me);
  const link = /^https:\/\/\S+$/.test(m.place);
  return (
    <Dialog title={m.title} onClose={onClose}>
      <div className="space-y-5">
        <p className="text-soft">{dayName(m.day)}{m.start && `, ${clock(m.start)}`}{m.finish && ` to ${clock(m.finish)}`}{m.place && !link && ` · ${m.place}`}<br />From {m.by}{m.projectId && <> · <Link href={`/office/projects/${m.projectId}`} className="text-label underline underline-offset-4">{m.project}</Link></>}</p>
        {link && <a href={m.place} target="_blank" rel="noreferrer" className={gold}>Join the meeting</a>}
        {m.about && <p className="whitespace-pre-line [overflow-wrap:anywhere]">{m.about}</p>}
        <div><h3 className="mb-1.5 text-[14px] font-semibold">Who comes</h3>{m.people.length ? <ul className="space-y-1 text-[14.5px]">{m.people.map((p) => <li key={p.id}>{p.name}<span className="text-soft">{p.answer === "yes" ? ", coming" : p.answer === "no" ? ", cannot come" : ", no answer yet"}</span></li>)}</ul> : <p className="text-[14.5px]">{m.department ? `Everyone in ${m.department}` : "Everyone"}</p>}</div>
        {mine && m.byId !== me && <div className="flex flex-wrap gap-2.5"><button type="button" disabled={busy} onClick={() => send(() => answerInvitation(m.id, true), onClose)} className={mine.answer === "yes" ? gold : plain}>I will come</button><button type="button" disabled={busy} onClick={() => send(() => answerInvitation(m.id, false), onClose)} className={mine.answer === "no" ? gold : plain}>I cannot come</button></div>}
        {m.mayWrite ? <form onSubmit={(e) => { e.preventDefault(); send(() => saveDecided(m.id, decided), onClose); }}><Label text="What was decided"><textarea rows={4} value={decided} onChange={(e) => setDecided(e.target.value)} className={input} /></Label>{decided !== m.decided && <button disabled={busy} className={`${gold} mt-2.5`}>Save</button>}</form> : m.decided && <div><h3 className="mb-1.5 text-[14px] font-semibold">What was decided</h3><p className="whitespace-pre-line">{m.decided}</p></div>}
        {error && <Message bad text={error} />}
        {m.mayWrite && <button type="button" disabled={busy} onClick={() => { let id = 0; send(async () => { if (decided !== m.decided) { const kept = await saveDecided(m.id, decided); if (!kept.ok) return kept; } const r = await startPaper("minutes", m.id); if (r.ok) id = r.value; return r; }, () => router.push(`/office/minutes/${id}`)); }} className={plain}>Write minutes</button>}
        {m.mayChange && <div className="flex gap-2.5 border-t border-ink/10 pt-4"><button type="button" onClick={() => setEditing(true)} className={plain}>Change</button><button type="button" disabled={busy} onClick={() => confirm("Remove this meeting? The people who were invited are told.") && send(() => dropMeeting(m.id), onClose)} className={danger}>Remove</button></div>}
      </div>
    </Dialog>
  );
}

function MeetingForm({ meeting: m, day, people, projects, departments, me, onClose }: { meeting?: Meeting; day: string; people: Person[]; projects: Person[]; departments: Person[]; me: number; onClose: () => void }) {
  const [v, setV] = useState<MeetingInput>({ title: m?.title ?? "", day, start: m?.start ?? "", finish: m?.finish ?? "", place: m?.place ?? "", about: m?.about ?? "", decided: m?.decided ?? "", project: m?.projectId ?? null, department: m?.departmentId ?? null, people: m?.people.map((p) => p.id) ?? [], weeks: 1 });
  const [who, setWho] = useState(m && !m.people.length ? (m.departmentId ? String(m.departmentId) : "all") : "some");
  const { busy, error, setError, send } = useSend();
  const known = [...people, ...(m?.people ?? []).filter((p) => !people.some((x) => x.id === p.id))].filter((p) => m || p.id !== me);
  const places = m?.projectId && !projects.some((p) => p.id === m.projectId) ? [{ id: m.projectId, name: m.project }, ...projects] : projects;
  return (
    <Dialog title={m ? "Change meeting" : "New meeting"} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (who === "some" && !v.people.length) return setError("Choose who comes."); send(() => saveMeetingRecord(m?.id ?? null, { ...v, people: who === "some" ? v.people : [], department: who === "some" || who === "all" ? null : Number(who) }), onClose); }}>
        <Label text="What is it about?"><input required autoFocus maxLength={160} value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} className={input} /></Label>
        <div className="grid gap-4 sm:grid-cols-3">
          <Label text="Day"><input type="date" required value={v.day} onChange={(e) => setV({ ...v, day: e.target.value })} className={input} /></Label>
          <Label text="From"><input type="time" value={v.start} onChange={(e) => setV({ ...v, start: e.target.value })} className={input} /></Label>
          <Label text="Until"><input type="time" value={v.finish} onChange={(e) => setV({ ...v, finish: e.target.value })} className={input} /></Label>
        </div>
        <Label text="Who comes?"><select value={who} onChange={(e) => setWho(e.target.value)} className={input}><option value="some">People I choose</option><option value="all">Everyone in the office</option>{departments.map((d) => <option key={d.id} value={d.id}>Everyone in {d.name}</option>)}</select></Label>
        {who === "some" && <div role="group" aria-label="People" className="flex max-h-[140px] flex-wrap gap-x-5 gap-y-2 overflow-y-auto rounded-[10px] border border-ink/20 bg-page px-3.5 py-3">{known.map((p) => <Tick key={p.id} text={p.id === me ? `${p.name} (me)` : p.name} checked={v.people.includes(p.id)} onChange={(on) => setV({ ...v, people: on ? [...v.people, p.id] : v.people.filter((x) => x !== p.id) })} />)}</div>}
        <Label text="Place or link (optional)"><input value={v.place} maxLength={300} onChange={(e) => setV({ ...v, place: e.target.value })} placeholder="Meeting room, or a Google Meet link" className={input} /></Label>
        <Label text="Project (optional)"><select value={v.project ?? ""} onChange={(e) => setV({ ...v, project: e.target.value ? Number(e.target.value) : null })} className={input}><option value="">None</option>{places.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Label>
        <Label text="Details (optional)"><textarea rows={3} value={v.about} onChange={(e) => setV({ ...v, about: e.target.value })} className={input} /></Label>
        {!m && <Label text="Again every week?"><select value={v.weeks} onChange={(e) => setV({ ...v, weeks: Number(e.target.value) })} className={input}><option value={1}>No, only once</option>{[4, 8, 12, 26].map((n) => <option key={n} value={n}>Every week, {n} times</option>)}</select></Label>}
        {error && <Message bad text={error} />}
        <button disabled={busy} className={gold}>{busy ? "Saving…" : m ? "Save" : "Send invitation"}</button>
      </form>
    </Dialog>
  );
}
