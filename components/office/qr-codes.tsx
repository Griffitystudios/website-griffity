"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { cancelQrCode, dropQrFile, saveQrCode } from "@/app/office/actions";
import { box, call, danger, Dialog, gold, input, Message, pageTitle, plain } from "@/components/admin/ui";
import { firstLook, places, type CodeLook, type NumberWish, type Place } from "@/lib/office/code-words";
import type { CodeInput, CustomCode, NumberChoices } from "@/lib/office/custom-codes";
import DatePick from "./date-pick";
import { day, Label, Tick } from "./form";

const small = "rounded-[8px] border border-ink/20 px-3 py-1.5 text-[13.5px] hover:border-gold";

/** QR codes for files that were made somewhere else */
export default function QrCodes({ list, choices, today, test }: { list: CustomCode[]; choices: NumberChoices; today: string; test: boolean }) {
  const [open, setOpen] = useState<number | "new" | null>(null);
  const [search, setSearch] = useState("");
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const found = list.filter((c) => words.every((w) => `${c.number} ${c.title} ${c.person} ${c.note} ${c.file} ${day(c.day)}`.toLowerCase().includes(w)));
  const chosen = list.find((c) => c.id === open);
  return (
    <div className="mx-auto max-w-[1100px]">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div><h1 className={pageTitle}>QR codes</h1><p className="mt-1.5 max-w-[620px] text-soft">For certificates and other files you made in another program. Whoever scans the code sees on our website that it is real. Only super admins see this page.</p></div>
        <button type="button" onClick={() => setOpen("new")} className={gold}>New QR code</button>
      </div>
      {test && <div className="mb-4"><Message text="This is the test site. Codes from here open the test site, so do not print them on real papers." /></div>}
      {list.length > 6 && <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search" aria-label="Search" className={`${input} mb-4 max-w-[360px]`} />}
      {found.length ? (
        <ul className={`${box} divide-y divide-ink/10 overflow-hidden`}>{found.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <span className="shrink-0 rounded-[8px] bg-white p-2"><img src={`/office/qr-file/${c.id}?kind=svg&look=1&v=${c.number}${c.look.number}${c.look.words}${c.look.light}${c.look.back}`} alt="" className={`h-14 w-auto ${c.look.light && !c.look.back ? "invert" : ""} ${c.cancelled !== null ? "opacity-30" : ""}`} /></span>
            <span className="min-w-[180px] flex-1"><span className={`block font-medium [overflow-wrap:anywhere] ${c.cancelled !== null ? "text-soft line-through" : ""}`}>{c.title}</span><span className="block text-[13px] text-soft [overflow-wrap:anywhere]">{[c.number, c.person, day(c.day), c.file, c.shown && "everyone can open the file"].filter(Boolean).join(" · ")}</span>{c.cancelled !== null && <span className="block text-[13px] text-red-500">Cancelled: {c.cancelled}</span>}</span>
            {c.cancelled === null && <span className="flex flex-wrap gap-2">
              {c.file && <a href={`/office/qr-file/${c.id}?kind=file`} className={small}>File with code</a>}
              <a href={`/office/qr-file/${c.id}?kind=png`} className={small}>PNG</a><a href={`/office/qr-file/${c.id}?kind=svg`} className={small}>SVG</a>
              <button type="button" onClick={() => setOpen(c.id)} className={small}>Change</button>
            </span>}
          </li>))}</ul>
      ) : <p className={`${box} px-5 py-10 text-center text-soft`}>{search ? "Nothing found." : "No QR codes yet."}</p>}
      {(open === "new" || chosen) && <CodeForm key={String(open)} code={chosen} choices={choices} today={today} onClose={() => setOpen(null)} onMade={setOpen} />}
    </div>
  );
}

function CodeForm({ code: c, choices, today, onClose, onMade }: { code?: CustomCode; choices: NumberChoices; today: string; onClose: () => void; onMade: (id: number) => void }) {
  const router = useRouter();
  const [v, setV] = useState<CodeInput>(c ? { wish: { way: "none", department: choices.department, type: "DOC", number: "" }, title: c.title, person: c.person, day: c.day, note: c.note, shown: c.shown, look: c.look } : { wish: { way: "new", department: choices.department, type: choices.types.some((t) => t.code === "DOC") ? "DOC" : (choices.types[0]?.code ?? ""), number: "" }, title: "", person: "", day: today, note: "", shown: false, look: firstLook });
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [reason, setReason] = useState<string | null>(null);
  const set = (part: Partial<CodeInput>) => { setV({ ...v, ...part }); setSaved(false); };
  const look = (part: Partial<CodeLook>) => set({ look: { ...v.look, ...part } });
  const wish = (part: Partial<NumberWish>) => set({ wish: { ...v.wish, ...part } });
  const [copied, setCopied] = useState(false);
  const hasFile = Boolean(file || c?.file);
  const save = async () => {
    setBusy(true); setError("");
    const r = await call(() => saveQrCode(c?.id ?? null, v));
    if (!r.ok) { setBusy(false); setError(r.error); return false; }
    let wrong = "";
    if (file) {
      const sent = await fetch(`/office/qr-file/upload?id=${r.value}&name=${encodeURIComponent(file.name)}`, { method: "POST", body: file }).catch(() => null);
      const a = (await sent?.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (a?.ok) setFile(null); else wrong = a?.error ?? "The file did not arrive. Check your internet and try again.";
    }
    setBusy(false); router.refresh();
    if (wrong) { setError(wrong); if (!c) onMade(r.value); return false; }
    if (c) setSaved(true); else onMade(r.value);
    return true;
  };
  const see = async () => { const tab = window.open("", "_blank"); if (await save()) { if (tab) tab.location.href = `/office/qr-file/${c!.id}?kind=file&look=1`; } else tab?.close(); };
  const run = async (work: () => Promise<{ ok: true; value: unknown } | { ok: false; error: string }>, close: boolean) => { setBusy(true); setError(""); const r = await call(work); setBusy(false); if (!r.ok) return setError(r.error); router.refresh(); if (close) onClose(); };
  return (
    <Dialog title={c ? "QR code" : "New QR code"} onClose={onClose}>
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Label text="What is it?"><input required value={v.title} maxLength={160} placeholder="Certificate of Appreciation" onChange={(e) => set({ title: e.target.value })} className={input} /></Label>
        <Label text="Who is it for? (optional)"><input value={v.person} maxLength={160} onChange={(e) => set({ person: e.target.value })} className={input} /></Label>
        <DatePick label="Date" value={v.day} onChange={(d) => d && set({ day: d })} />
        {c?.number ? <div className="text-[14px]"><span className="mb-1.5 block font-medium">Reference number</span><span className="flex flex-wrap items-center gap-3"><b className="font-medium tabular-nums [overflow-wrap:anywhere]">{c.number}</b><button type="button" onClick={async () => { await navigator.clipboard?.writeText(c.number).then(() => setCopied(true), () => {}); }} className={small}>{copied ? "Copied" : "Copy"}</button></span></div> : <>
          <Label text="Reference number" help={v.wish.way === "new" ? "You see it right after you save. It is also in the register." : undefined}><select value={v.wish.way} onChange={(e) => wish({ way: e.target.value as NumberWish["way"] })} className={input}><option value="new">Make a new number</option><option value="old">Use a number I have already</option><option value="none">Without a number</option></select></Label>
          {v.wish.way === "new" && <div className="grid gap-4 sm:grid-cols-2"><Label text="Department"><select value={v.wish.department ?? ""} onChange={(e) => wish({ department: Number(e.target.value) })} className={input}>{choices.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></Label><Label text="Kind of paper"><select value={v.wish.type} onChange={(e) => wish({ type: e.target.value })} className={input}>{choices.types.map((t) => <option key={t.code} value={t.code}>{t.name}</option>)}</select></Label></div>}
          {v.wish.way === "old" && <Label text="The number"><input required value={v.wish.number} maxLength={60} placeholder="GS-BS-DOC-2026-12-30-01" onChange={(e) => wish({ number: e.target.value })} className={input} /></Label>}
        </>}
        <Label text="Note (optional)" help="Whoever scans the code sees the number, what, who, date and note. Write nothing private."><input value={v.note} maxLength={300} onChange={(e) => set({ note: e.target.value })} className={input} /></Label>
        <Label text="Your file (optional)" help="PDF, PNG or JPG, 40 MB at most. The code is put on it for you. Without a file you download only the code and place it yourself."><input key={c?.file ?? ""} type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setSaved(false); }} className="block w-full text-[14px] file:mr-3 file:rounded-[8px] file:border file:border-ink/20 file:bg-transparent file:px-3 file:py-1.5 file:text-ink" /></Label>
        {c?.file && !file && <p className="flex flex-wrap items-baseline gap-x-3 text-[14px]"><span className="[overflow-wrap:anywhere]">{c.file}</span><button type="button" disabled={busy} onClick={() => confirm("Remove this file from the office? The code stays.") && run(() => dropQrFile(c.id), true)} className="text-[13px] text-soft underline underline-offset-4 hover:text-red-500">Remove</button></p>}
        {hasFile && <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Label text="Where on the page?"><select value={v.look.place} onChange={(e) => look({ place: e.target.value as Place })} className={input}>{Object.entries(places).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></Label>
            <Label text="On which page?"><select value={v.look.pages} onChange={(e) => look({ pages: e.target.value as CodeLook["pages"] })} className={input}><option value="last">Last page</option><option value="first">First page</option><option value="all">Every page</option></select></Label>
            <Label text="Size in mm"><input type="number" min={12} max={80} value={v.look.size || ""} onChange={(e) => look({ size: Number(e.target.value) })} className={input} /></Label>
            <Label text="From the edge in mm"><input type="number" min={0} max={100} value={v.look.edge} onChange={(e) => look({ edge: Number(e.target.value) })} className={input} /></Label>
          </div>
          <Tick text="Everyone who scans can open the file" checked={v.shown} onChange={(shown) => set({ shown })} />
        </>}
        <Tick text="Write “Scan to Verify Authenticity” beside it" checked={v.look.words} onChange={(words) => look({ words })} />
        {(c?.number || v.wish.way !== "none") && <Tick text="Write the reference number beside it" checked={v.look.number} onChange={(number) => look({ number })} />}
        <Tick text="White code, for a dark design" checked={v.look.light} onChange={(light) => look({ light })} />
        <Tick text={v.look.light ? "Dark box behind it" : "White box behind it"} checked={v.look.back} onChange={(back) => look({ back })} />
        {v.look.light && <p className="text-[13px] text-soft">Some older phones cannot read a white code. Scan it once before you print. A dark code with a white box always works.</p>}
        {error && <Message bad text={error} />}
        <div className="flex flex-wrap items-center gap-2.5"><button disabled={busy} className={gold}>{busy ? "Saving…" : c ? "Save" : "Make the code"}</button>{c && hasFile && <button type="button" disabled={busy} onClick={see} className={plain}>Save and look at it</button>}{saved && <span role="status" className="text-[13px] text-soft">Saved</span>}</div>
        {c && <div className="border-t border-ink/10 pt-4">
          <p className="mb-3 text-[14px] font-medium">Download</p>
          <div className="flex flex-wrap gap-2">{c.file && <a href={`/office/qr-file/${c.id}?kind=file`} className={small}>File with code</a>}<a href={`/office/qr-file/${c.id}?kind=png`} className={small}>PNG, only the code</a><a href={`/office/qr-file/${c.id}?kind=svg`} className={small}>SVG, only the code</a><a href={c.link} target="_blank" rel="noreferrer" className={small}>See what a scan shows</a></div>
          <p className="mt-3 text-[13px] text-soft">Save first, then download.</p>
          {reason === null ? <button type="button" onClick={() => setReason("")} className={`${danger} mt-5`}>Cancel this code</button> : <div className="mt-5 grid gap-3"><Label text="Why is it cancelled?" help="A scan will then say that it was cancelled. This cannot be taken back."><input autoFocus value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} className={input} /></Label><div className="flex gap-2.5"><button type="button" disabled={busy || !reason.trim()} onClick={() => run(() => cancelQrCode(c.id, reason), true)} className={danger}>Cancel it</button><button type="button" onClick={() => setReason(null)} className={plain}>Keep it</button></div></div>}
        </div>}
      </form>
    </Dialog>
  );
}
