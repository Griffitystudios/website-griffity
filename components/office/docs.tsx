"use client";

import { Empty } from "./amber-says";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { chatPaper, chatPaperWords, startLetter, startPaper } from "@/app/office/actions";
import { box, call, Dialog, gold, input, Message, pageTitle, plain } from "@/components/admin/ui";
import { kindNames, type Kind } from "@/lib/office/doc-words";
import type { DocLine, Starts } from "@/lib/office/docs";
import type { Field } from "@/lib/office/letter-templates";
import DatePick from "./date-pick";
import { day, Label } from "./form";

const about: Record<Kind, string> = {
  letter: "Letters, contracts and certificates on the Griffity letterhead. Each one gets a reference number and a QR code when you finish it.",
  minutes: "What was talked about and decided. For a meeting in the calendar, open it there and press “Write minutes”.",
  board: "Meetings of the directors, with votes and signatures. Only people with this permission see them.",
};

export default function Docs({ kind, list, starts, mayMake, today }: { kind: Kind; list: DocLine[]; starts?: Starts; mayMake: boolean; today: string }) {
  const router = useRouter();
  const [making, setMaking] = useState(false);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { href, many } = kindNames[kind];
  const start = async () => {
    if (kind === "letter") return setMaking(true);
    setBusy(true); setError("");
    const r = await call(() => startPaper(kind, null));
    if (!r.ok) { setBusy(false); return setError(r.error); }
    router.push(`${href}/${r.value}`);
  };
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const found = list.filter((d) => words.every((w) => `${d.number} ${d.title} ${d.client} ${d.by} ${day(d.day)}`.toLowerCase().includes(w)));
  return (
    <div className="mx-auto max-w-[1100px]">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div><h1 className={pageTitle}>{many}</h1><p className="mt-1.5 max-w-[600px] text-soft">{about[kind]}</p></div>
        {mayMake && <button type="button" disabled={busy} onClick={start} className={gold}>{busy ? "Opening…" : kind === "letter" ? "New paper" : kind === "minutes" ? "New minutes" : "New board meeting"}</button>}
      </div>
      {error && <div className="mb-4"><Message bad text={error} /></div>}
      {list.length > 6 && <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search" aria-label="Search" className={`${input} mb-4 max-w-[360px]`} />}
      {found.length ? (
        <ul className={`${box} divide-y divide-ink/10 overflow-hidden`}>{found.map((d) => (
          <li key={d.id}><Link href={`${href}/${d.id}`} className="grid gap-x-6 gap-y-1 px-5 py-3.5 hover:text-label md:grid-cols-[250px_minmax(0,1fr)_190px] md:items-center">
            <span className={`font-medium tabular-nums [overflow-wrap:anywhere] ${d.cancelled !== null ? "text-soft line-through" : ""}`}>{d.number || "Draft"}{d.version > 1 && <span className="block text-[13px] font-normal text-soft">Version {d.version}{d.draft && ", draft"}</span>}</span>
            <span className="min-w-0"><span className="block [overflow-wrap:anywhere]">{d.title}</span><span className="block text-[13px] text-soft">{[d.client, d.shared && (d.answer === "yes" ? "confirmed by the client" : d.answer === "no" ? "the client wants a change" : "shared with the client")].filter(Boolean).join(" · ")}</span></span>
            <span className="text-[13px] text-soft md:text-right">{day(d.day)}<span className="block">{d.mine ? <b className="font-semibold text-label">Waiting for your signature</b> : d.cancelled !== null ? "Cancelled" : d.draft ? `Draft by ${d.by}` : d.signers ? `${d.signs} of ${d.signers} signed` : d.by}</span></span>
          </Link></li>))}</ul>
      ) : search ? <p className={`${box} px-5 py-10 text-center text-soft`}>Nothing found.</p> : <Empty title={kind === "letter" ? "No papers yet" : kind === "minutes" ? "No minutes yet" : "No board meetings yet"} action={mayMake && (kind === "letter" ? "New paper" : kind === "minutes" ? "New minutes" : "New board meeting")} onAction={start} />}
      {making && starts && <NewLetter starts={starts} today={today} onClose={() => setMaking(false)} />}
    </div>
  );
}

function NewLetter({ starts, today, onClose }: { starts: Starts; today: string; onClose: () => void }) {
  const router = useRouter();
  const { templates, clients, people } = starts;
  const [key, setKey] = useState(starts.blank ? "blank" : (templates[0]?.key ?? ""));
  const [date, setDate] = useState(today);
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const t = templates.find((x) => x.key === key);
  const make = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError("");
    const r = await call(() => startLetter({ template: key, day: date, values }));
    if (!r.ok) { setBusy(false); return setError(r.error); }
    router.push(`/office/letters/${r.value}`);
  };
  const set = (f: Field, value: string) => setValues((v) => {
    const c = f.kind === "client" ? clients.find((x) => x.id === Number(value)) : undefined;
    return { ...v, [f.key]: value, ...(c && { party: c.name, address: c.address, contact: c.contact }) };
  });
  const answer = (f: Field) => {
    const p = { required: f.required, value: values[f.key] ?? f.value ?? "", className: input, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => set(f, e.target.value) };
    if (f.kind === "long") return <textarea rows={3} {...p} />;
    if (f.kind === "client") return <select {...p}><option value="">Not in the list</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>;
    if (f.kind === "choice" || f.kind === "department") return <select {...p}>{!p.value && <option value="">Choose</option>}{f.options?.map((o) => <option key={o}>{o}</option>)}</select>;
    return <input type={f.kind === "date" ? "date" : "text"} inputMode={f.kind === "money" || f.kind === "number" ? "decimal" : undefined} placeholder={f.kind === "money" ? "Rs" : undefined} list={f.kind === "person" ? "office-people" : undefined} autoComplete="off" {...p} />;
  };
  const wide = (f: Field) => f.kind === "long" || f.kind === "person" || f.kind === "client";
  return (
    <Dialog title="New paper" onClose={onClose}>
      <form onSubmit={make} className="grid gap-4">
        <Label text="What do you need?" help={t?.about ?? "An empty letter on the letterhead."}><select value={key} onChange={(e) => { setKey(e.target.value); setValues({}); setError(""); }} className={input}>{starts.blank && <option value="blank">Blank letter</option>}{(["For the team", "For clients and others"] as const).map((g) => { const list = templates.filter((x) => x.group === g); return list.length > 0 && <optgroup key={g} label={g}>{list.map((x) => <option key={x.key} value={x.key}>{x.title}</option>)}</optgroup>; })}</select></Label>
        {t && <div key={key} className="grid items-start gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><DatePick label="Date of the paper" value={date} onChange={setDate} /></div>
          {t.fields.filter((f) => f.kind !== "client" || clients.length).map((f) => <div key={f.key} className={wide(f) ? "sm:col-span-2" : ""}><Label text={`${f.label}${f.required ? "" : " (optional)"}`} help={f.help}>{answer(f)}</Label></div>)}
          <datalist id="office-people">{people.map((n) => <option key={n} value={n} />)}</datalist>
        </div>}
        {t && <p className="text-[13px] text-soft">What you leave empty stays in [brackets], so you can write it later. You can change every word after this.</p>}
        {error && <Message bad text={error} />}
        <button disabled={busy || !key} className={gold}>{busy ? "Opening…" : "Start writing"}</button>
      </form>
    </Dialog>
  );
}

/** WhatsApp with a private link to the PDF */
export function DocChat({ id, onClose }: { id: number; onClose: () => void }) {
  const [v, setV] = useState<{ phone: string; body: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [link, setLink] = useState("");
  const asked = useRef(false);
  useEffect(() => { if (asked.current) return; asked.current = true; call(() => chatPaperWords(id)).then((r) => (r.ok ? setV(r.value) : setError(r.error))); }, [id]);
  const open = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!v || busy) return;
    setBusy(true); setError("");
    // Opened before the answer comes, otherwise the browser blocks it
    const tab = window.open("", "_blank");
    const r = await call(() => chatPaper(id, v));
    setBusy(false);
    if (!r.ok) { tab?.close(); return setError(r.error); }
    if (!tab) return setLink(r.value);
    tab.opener = null; tab.location.href = r.value;
    onClose();
  };
  return (
    <Dialog title="WhatsApp" onClose={onClose}>
      <form onSubmit={open} className="grid gap-4">
        {v && <><Label text="WhatsApp number"><input required inputMode="tel" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} placeholder="+977 98…" className={input} /></Label>
        <Label text="Message" help="A private link to the PDF is added at the end. It works for 90 days. You press send in WhatsApp."><textarea required rows={8} value={v.body} onChange={(e) => setV({ ...v, body: e.target.value })} className={input} /></Label></>}
        {error && <Message bad text={error} />}
        {link && <a href={link} target="_blank" rel="noreferrer" className="text-label underline underline-offset-4">Open WhatsApp</a>}
        <div className="flex gap-2.5"><button disabled={!v || busy} className={gold}>{busy ? "Opening…" : "Open WhatsApp"}</button><button type="button" onClick={onClose} className={plain}>Back</button></div>
      </form>
    </Dialog>
  );
}
