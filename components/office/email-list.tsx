"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LuPaperclip } from "react-icons/lu";
import { askCopyCode, confirmCopyCode, dropTemplate } from "@/app/office/actions";
import { box, call, gold, input, Message, pageTitle, plain } from "@/components/admin/ui";
import type { EmailLine } from "@/lib/office/emails";
import { HostingerInbox } from "./hostinger";
import { SAVED } from "./send";

const when = (at: number) => { const d = new Date(at), o = { timeZone: "Asia/Kathmandu" } as const; return d.toLocaleDateString("en-CA", o) === new Date().toLocaleDateString("en-CA", o) ? d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", ...o }) : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", ...o }); };
const states: Record<string, string> = { failed: "Not sent", unsure: "Not sure if it was sent", sending: "Sending…" };

export function EmailRows({ list, who }: { list: EmailLine[]; /** Show who sent it */ who?: boolean }) {
  return (
    <ul className={`${box} divide-y divide-ink/10 overflow-hidden`}>
      {list.map((e) => (
        <li key={e.id}><Link href={`/office/email/${e.id}`} className="grid gap-x-6 gap-y-0.5 px-5 py-3.5 hover:text-label md:grid-cols-[220px_minmax(0,1fr)_110px] md:items-center">
          <span className="min-w-0 truncate text-[14px]">{e.to || "Nobody yet"}{who && <span className="block truncate text-[13px] text-soft">{e.by}</span>}</span>
          <span className="min-w-0"><span className="flex items-center gap-2"><span className="truncate font-medium">{e.subject || "No subject"}</span>{e.files > 0 && <LuPaperclip aria-label="Has files" className="shrink-0 text-[14px] text-soft" />}</span><span className="block truncate text-[13px] text-soft">{e.start}</span></span>
          <span className="text-[13px] text-soft md:text-right" suppressHydrationWarning>{when(e.at)}{states[e.state] && <span className="block text-red-500">{states[e.state]}</span>}</span>
        </Link></li>
      ))}
    </ul>
  );
}

/** The first time: the notice, and the address for the person's own copy */
export function EmailSetup({ address, waiting, suggested, onDone }: { address: string; waiting: string; suggested: string; onDone?: () => void }) {
  const router = useRouter();
  const [to, setTo] = useState(waiting || suggested);
  const [asked, setAsked] = useState(waiting);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const go = async (work: () => Promise<{ ok: true; value: unknown } | { ok: false; error: string }>, then: () => void) => { setBusy(true); setError(""); const r = await call<unknown>(work); setBusy(false); if (r.ok) then(); else setError(r.error); };
  return (
    <div className={`${box} max-w-[560px] p-5 md:p-7`}>
      <p className="text-[17px] font-medium leading-[1.5]">{SAVED}</p>
      <p className="mt-2 text-[14px] text-soft">{address ? `Your own copy goes to ${address}. You can choose another address here.` : "You also get a copy of everything you send, in your own email. Choose the address and confirm it with a code."}</p>
      {!asked ? (
        <form className="mt-5 grid gap-4" onSubmit={(e) => { e.preventDefault(); go(() => askCopyCode(to), () => setAsked(to.trim().toLowerCase())); }}>
          <label className="block text-[14px] font-medium"><span className="mb-1.5 block">Your own email</span><input required type="email" autoComplete="email" value={to} onChange={(e) => setTo(e.target.value)} placeholder="name@gmail.com" className={input} /></label>
          {error && <Message text={error} bad />}
          <div><button disabled={busy} className={gold}>{busy ? "Sending…" : "Send me a code"}</button></div>
        </form>
      ) : (
        <form className="mt-5 grid gap-4" onSubmit={(e) => { e.preventDefault(); go(() => confirmCopyCode(code), () => { onDone?.(); router.refresh(); }); }}>
          <label className="block text-[14px] font-medium"><span className="mb-1.5 block">The code we sent to {asked}</span><input required inputMode="numeric" autoComplete="one-time-code" maxLength={8} value={code} onChange={(e) => setCode(e.target.value)} className={`${input} max-w-[200px] text-[20px] tracking-[0.2em]`} /></label>
          <p className="-mt-1.5 text-[13px] text-soft">No code? Check that the address is right, and look in Spam.</p>
          {error && <Message text={error} bad />}
          <div className="flex flex-wrap gap-3"><button disabled={busy} className={gold}>{busy ? "Checking…" : "Confirm"}</button><button type="button" disabled={busy} onClick={() => { setAsked(""); setCode(""); setError(""); }} className={plain}>Use another address</button></div>
        </form>
      )}
    </div>
  );
}

type Tab = "sent" | "all" | "drafts" | "templates";
export function EmailHome({ tab, list, more, page, search, others, copy, waiting, templates, change = false }: { /** Open the form for the person's own address */ change?: boolean; tab: Tab; list: EmailLine[]; more: boolean; page: number; search: string; others: boolean; copy: string; waiting: string; templates: { id: number; name: string; subject: string; mine: boolean }[] }) {
  const router = useRouter();
  const [changing, setChanging] = useState(change);
  const [error, setError] = useState("");
  const tabs: [Tab, string][] = [["sent", "Sent"], ...(others ? [["all", "Everyone's"] as [Tab, string]] : []), ["drafts", "Drafts"], ["templates", "Templates"]];
  const to = (p: number) => `/office/email?${new URLSearchParams({ tab, ...(search ? { q: search } : {}), page: String(p) })}`;
  return (
    <div className="mx-auto max-w-[1100px]">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div><h1 className={pageTitle}>Email</h1><p className="mt-1.5 max-w-[620px] text-soft">Your own copy goes to {copy}. <button type="button" onClick={() => setChanging(!changing)} className="underline underline-offset-4 hover:text-label">{changing ? "Close" : "Change"}</button></p></div>
        <Link href="/office/email/new" className={gold}>Write an email</Link>
      </div>
      <div className={`${box} mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-4 text-[14px]`}>
        <p className="max-w-[640px]"><span className="font-medium">You can only send from here.</span> <span className="text-soft">Answers arrive in the Hostinger inbox of info@griffitystudios.com. No access? Ask an admin.</span></p>
        <HostingerInbox text="Open the Hostinger inbox" />
      </div>
      {changing && <div className="mb-6"><EmailSetup address={copy} waiting={waiting} suggested="" onDone={() => setChanging(false)} /></div>}
      <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-3">
        <nav aria-label="Emails" className="flex flex-wrap gap-5 text-[15px]">{tabs.map(([k, t]) => <Link key={k} href={`/office/email?tab=${k}`} aria-current={tab === k ? "page" : undefined} className={`border-b-2 pb-1 ${tab === k ? "border-gold font-medium" : "border-transparent text-soft hover:text-ink"}`}>{t}</Link>)}</nav>
        {tab !== "templates" && <form action="/office/email" className="ml-auto w-full md:w-[320px]"><input type="hidden" name="tab" value={tab} /><input type="search" name="q" defaultValue={search} placeholder="Search name, subject or text" aria-label="Search" className={`${input} py-2 text-[14px]`} /></form>}
      </div>
      {error && <div className="mb-4"><Message text={error} bad /></div>}
      {tab === "templates" ? (templates.length ? <ul className={`${box} divide-y divide-ink/10`}>{templates.map((t) => <li key={t.id} className="flex flex-wrap items-center gap-x-5 gap-y-1 px-5 py-3.5"><span className="min-w-0 flex-1"><span className="block font-medium">{t.name}</span><span className="block truncate text-[13px] text-soft">{t.subject}</span></span><Link href={`/office/email/new?template=${t.id}`} className="text-[14px] text-label underline underline-offset-4">Use it</Link>{t.mine && <button type="button" onClick={async () => { if (!confirm(`Delete the template “${t.name}”?`)) return; const r = await call(() => dropTemplate(t.id)); if (r.ok) router.refresh(); else setError(r.error); }} className="text-[14px] text-soft hover:text-red-500">Delete</button>}</li>)}</ul> : <p className="text-soft">No templates yet. Write an email and press “Save as template”.</p>)
        : list.length ? <EmailRows list={list} who={tab === "all"} /> : <p className="text-soft">{search ? "Nothing found." : tab === "drafts" ? "No drafts." : "Nothing sent yet."}</p>}
      {(page > 1 || more) && <div className="mt-5 flex gap-3">{page > 1 && <Link href={to(page - 1)} className={plain}>Newer</Link>}{more && <Link href={to(page + 1)} className={plain}>Older</Link>}</div>}
    </div>
  );
}
