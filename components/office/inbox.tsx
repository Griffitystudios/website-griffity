"use client";

import { Empty } from "./amber-says";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LuPaperclip } from "react-icons/lu";
import { dropInbox, makeClientFrom, saveInbox } from "@/app/office/actions";
import { box, call, danger, gold, input, Message, pageTitle, plain } from "@/components/admin/ui";
import { CV_MONTHS, states, type InboxItem, type InboxKind, type InboxLine } from "@/lib/office/inbox-words";
import { inlineLink } from "./hostinger";

const words = {
  message: { title: "Website messages", about: "What visitors sent with “Send message” and the online shop questionnaire. Each one is also emailed to the company, as before.", home: "/office/messages", none: "No messages yet." },
  application: { title: "Job applications", about: `What people sent from the careers page. Each one is also emailed to the company, as before. CVs are deleted here after ${CV_MONTHS} months.`, home: "/office/applications", none: "No applications yet." },
};
const zone = { timeZone: "Asia/Kathmandu" } as const;
const short = (at: number) => { const d = new Date(at); return d.toLocaleDateString("en-CA", zone) === new Date().toLocaleDateString("en-CA", zone) ? d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", ...zone }) : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", ...zone }); };
const dot = (state: string) => <span className="inline-flex items-center gap-2 whitespace-nowrap text-[13px] text-soft"><span className={`h-2 w-2 rounded-full ${state === "New" ? "bg-gold" : state === "Hired" ? "bg-emerald-500" : state === "Rejected" || state === "Closed" ? "bg-soft/50" : "bg-soft"}`} />{state}</span>;

export function InboxList({ kind, state, search, page, counts, list, more }: { kind: InboxKind; state: string; search: string; page: number; counts: Record<string, number>; list: InboxLine[]; more: boolean }) {
  const w = words[kind];
  const to = (x: { state?: string; page?: number }) => { const q = new URLSearchParams({ ...((x.state ?? state) ? { state: x.state ?? state } : {}), ...(search ? { q: search } : {}), ...(x.page && x.page > 1 ? { page: String(x.page) } : {}) }); return q.size ? `${w.home}?${q}` : w.home; };
  return (
    <div className="mx-auto max-w-[1100px]">
      <h1 className={pageTitle}>{w.title}</h1>
      <p className="mb-6 mt-1.5 max-w-[680px] text-soft">{w.about}</p>
      <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-3">
        <nav aria-label="Show" className="flex flex-wrap gap-x-5 gap-y-2 text-[15px]">{["", ...states[kind]].map((s) => <Link key={s} href={to({ state: s })} aria-current={state === s ? "page" : undefined} className={`border-b-2 pb-1 ${state === s ? "border-gold font-medium" : "border-transparent text-soft hover:text-ink"}`}>{s || "All"}{s && counts[s] ? <span className="ml-1.5 text-[13px] text-soft">{counts[s]}</span> : null}</Link>)}</nav>
        <form action={w.home} className="ml-auto w-full md:w-[320px]">{state && <input type="hidden" name="state" value={state} />}<input type="search" name="q" defaultValue={search} placeholder="Search name, email or text" aria-label="Search" className={`${input} py-2 text-[14px]`} /></form>
      </div>
      {list.length ? (
        <ul className={`${box} divide-y divide-ink/10 overflow-hidden`}>{list.map((x) => (
          <li key={x.id}><Link href={`${w.home}/${x.id}`} className="grid gap-x-6 gap-y-1 px-5 py-3.5 hover:text-label md:grid-cols-[230px_minmax(0,1fr)_110px_100px] md:items-center">
            <span className="min-w-0"><span className={`block truncate ${x.state === "New" ? "font-semibold" : ""}`}>{x.name}</span><span className="block truncate text-[13px] text-soft">{x.email}</span></span>
            <span className="min-w-0">{x.subject && <span className="flex items-center gap-2 font-medium"><span className="truncate">{x.subject}</span></span>}<span className="flex items-center gap-2 text-[14px] text-soft"><span className="truncate">{x.start || "No text"}</span>{x.file && <LuPaperclip aria-label="Has a file" className="shrink-0 text-[14px]" />}</span></span>
            {dot(x.state)}
            <span className="text-[13px] text-soft md:text-right" suppressHydrationWarning>{short(x.at)}</span>
          </Link></li>
        ))}</ul>
      ) : search || state ? <p className="text-soft">Nothing found.</p> : <Empty title={w.none.replace(".", "")} text="Amber watches the door. When someone writes, it shows here." />}
      {(page > 1 || more) && <div className="mt-5 flex gap-3">{page > 1 && <Link href={to({ page: page - 1 })} className={plain}>Newer</Link>}{more && <Link href={to({ page: page + 1 })} className={plain}>Older</Link>}</div>}
    </div>
  );
}

export function InboxView({ item: x, level, canEmail, canClient }: { item: InboxItem; level: number; canEmail: boolean; canClient: boolean }) {
  const router = useRouter();
  const w = words[x.kind];
  const [state, setState] = useState(x.state);
  const [note, setNote] = useState(x.note);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const changed = state !== x.state || note.trim() !== x.note;
  const go = async <T,>(work: () => Promise<{ ok: true; value: T } | { ok: false; error: string }>, then: (value: T) => void) => { setBusy(true); setError(""); setSaved(""); const r = await call(work); setBusy(false); if (r.ok) then(r.value); else setError(r.error); };
  const save = (next = state) => go(() => saveInbox(x.kind, x.id, { state: next, note }), () => { setState(next); setSaved("Saved"); router.refresh(); });
  const subject = x.kind === "application" ? `Your application: ${x.subject}` : "Your message to Griffity Studios";
  const reply = canEmail ? `/office/email/new?${new URLSearchParams({ to: x.email, subject })}` : `mailto:${encodeURIComponent(x.email)}?subject=${encodeURIComponent(subject)}`;
  const link = /^https?:\/\//i.test(x.link) ? x.link : "";
  const when = new Date(x.at).toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", ...zone });
  const lines: [string, React.ReactNode][] = [
    ["Email", x.email && <a href={`mailto:${x.email}`} className="hover:text-label">{x.email}</a>],
    ["Phone", x.phone && <a href={`tel:${x.phone.replace(/[^\d+]/g, "")}`} className="hover:text-label">{x.phone}</a>],
    ["Showreel", x.link && (link ? <a href={link} target="_blank" rel="noopener noreferrer nofollow" className={inlineLink}>{x.link}</a> : x.link)],
    ["Client", x.client && <Link href={`/office/clients/${x.client.id}`} className={inlineLink}>{x.client.name}</Link>],
    ["Came", when],
  ];
  return (
    <div className="mx-auto max-w-[900px]">
      <p className="mb-3 text-[14px]"><Link href={w.home} className="text-soft hover:text-label">← {w.title}</Link></p>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0"><h1 className={`${pageTitle} [overflow-wrap:anywhere]`}>{x.name}</h1>{x.subject && <p className="mt-1.5 text-soft">{x.subject}</p>}</div>
        <div className="flex flex-wrap gap-2.5">
          {x.email && (canEmail ? <Link href={reply} className={gold}>Reply by email</Link> : <a href={reply} className={gold}>Reply by email</a>)}
          {canClient && !x.client && <button type="button" disabled={busy} onClick={() => go(() => makeClientFrom(x.id), (id) => router.push(`/office/clients/${id}`))} className={plain}>Make a client</button>}
        </div>
      </div>
      {error && <div className="mb-4"><Message text={error} bad /></div>}
      {x.mail === "failed" && <div className="mb-4"><Message bad text="The email to the company did not go. This page is the only copy." /></div>}
      <div className={`${box} mb-5 overflow-hidden`}>
        <dl className="grid gap-x-5 gap-y-1.5 border-b border-ink/10 px-5 py-4 text-[14px] sm:grid-cols-[90px_minmax(0,1fr)] md:px-7">{lines.filter(([, v]) => v).map(([k, v]) => <div key={k} className="contents"><dt className="text-soft">{k}</dt><dd className="[overflow-wrap:anywhere]">{v}</dd></div>)}</dl>
        <p className="whitespace-pre-wrap px-5 py-5 leading-[1.65] [overflow-wrap:anywhere] md:px-7">{x.body || <span className="text-soft">No text.</span>}</p>
        {x.fileName && <div className="border-t border-ink/10 px-5 py-4 text-[14px] md:px-7">{x.fileGone ? <span className="text-soft">{x.fileName} was deleted after {CV_MONTHS} months.</span> : <a href={`/office/inbox-file/${x.kind}/${x.id}`} className={plain}><LuPaperclip aria-hidden />{x.fileName}</a>}</div>}
      </div>
      {level >= 2 ? (
        <form onSubmit={(e) => { e.preventDefault(); save(); }} className={`${box} p-5 md:p-7`}>
          <p className="mb-2.5 text-[14px] font-medium" id="state">Where it stands</p>
          <div role="group" aria-labelledby="state" className="flex flex-wrap gap-2">{states[x.kind].map((s) => <button key={s} type="button" disabled={busy} aria-pressed={state === s} onClick={() => save(s)} className={`${plain} ${state === s ? "border-gold bg-gold/15 text-ink" : ""}`}>{s}</button>)}</div>
          <label className="mt-5 block text-[14px] font-medium"><span className="mb-1.5 block">Note for the team</span><textarea rows={3} maxLength={3000} value={note} onChange={(e) => { setNote(e.target.value); setSaved(""); }} placeholder="Called on Monday. Wants a price for branding." className={`${input} resize-y`} /></label>
          <div className="mt-4 flex flex-wrap items-center gap-3"><button disabled={busy || !changed} className={gold}>{busy ? "Saving…" : "Save note"}</button>{saved && <Message text={saved} />}{x.changed && !saved && <span className="text-[13px] text-soft">Last changed by {x.changed}</span>}
            {level >= 3 && <button type="button" disabled={busy} onClick={() => confirm(x.kind === "application" ? `Delete the application of ${x.name}, with the CV?` : `Delete the message from ${x.name}?`) && go(() => dropInbox(x.kind, x.id), () => { router.push(w.home); router.refresh(); })} className={`${danger} ml-auto`}>Delete</button>}
          </div>
        </form>
      ) : <div className={`${box} px-5 py-4 md:px-7`}>{dot(state)}{x.note && <p className="mt-3 whitespace-pre-wrap text-[15px]">{x.note}</p>}</div>}
    </div>
  );
}
