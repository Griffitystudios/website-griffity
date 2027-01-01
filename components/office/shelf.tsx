"use client";

import { Empty } from "./amber-says";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LuArrowUpRight, LuCheck, LuCopy } from "react-icons/lu";
import { dropShelfItem, saveShelfItem } from "@/app/office/actions";
import { box, call, Dialog, gold, input, Message, pageTitle, plain } from "@/components/admin/ui";
import type { ShelfInput, ShelfItem, ShelfKind } from "@/lib/office/shelf";

const day = (at: number) => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kathmandu" });
const site = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; } };
const small = "text-[13px] text-soft underline-offset-4 hover:text-label hover:underline";

function Prompt({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 420 || text.split("\n").length > 6;
  return (
    <>
      <p className={`whitespace-pre-wrap text-[14.5px] leading-[1.6] [overflow-wrap:anywhere] ${long && !open ? "line-clamp-5" : ""}`}>{text}</p>
      {long && <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="mt-1.5 text-[13px] text-label underline-offset-4 hover:underline">{open ? "Show less" : "Show all"}</button>}
    </>
  );
}

export default function Shelf({ list, admin }: { list: ShelfItem[]; admin: boolean }) {
  const router = useRouter();
  const [show, setShow] = useState<"" | ShelfKind>("");
  const [topic, setTopic] = useState("");
  const [find, setFind] = useState("");
  const [form, setForm] = useState<(ShelfInput & { id: number | null }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const topics = [...new Map(list.filter((x) => x.topic).map((x) => [x.topic.toLowerCase(), x.topic])).values()].sort((a, b) => a.localeCompare(b));
  const picked = topics.some((t) => t.toLowerCase() === topic.toLowerCase()) ? topic : "";
  const words = find.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = list.filter((x) => (!show || x.kind === show) && (!picked || x.topic.toLowerCase() === picked.toLowerCase()) && words.every((w) => `${x.title} ${x.text} ${x.url} ${x.topic} ${x.by}`.toLowerCase().includes(w)));
  const start = (kind: ShelfKind) => { setError(""); setForm({ id: null, kind, title: "", text: "", url: "", topic: picked }); };
  const close = () => { setForm(null); setError(""); };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form || busy) return;
    const { id, ...data } = form;
    setBusy(true); setError("");
    const r = await call(() => saveShelfItem(id, data));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    close(); router.refresh();
  };
  const drop = async (x: ShelfItem) => {
    if (!confirm(`Delete “${x.title}” for everyone?`)) return;
    setNotice("");
    const r = await call(() => dropShelfItem(x.id));
    if (r.ok) router.refresh(); else setNotice(r.error);
  };
  const copy = async (x: ShelfItem) => {
    setNotice("");
    try { await navigator.clipboard.writeText(x.kind === "prompt" ? x.text : x.url); setCopied(x.id); setTimeout(() => setCopied((n) => (n === x.id ? null : n)), 1800); }
    catch { setNotice("The browser did not allow copying. Select the text and copy it yourself."); }
  };
  const label = (text: string, field: React.ReactNode) => <label className="block text-[14px] font-medium"><span className="mb-1.5 block">{text}</span>{field}</label>;
  return (
    <div className="mx-auto max-w-[1100px]">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div><h1 className={pageTitle}>Prompts and links</h1><p className="mt-1.5 max-w-[620px] text-soft">Useful for the whole team. Everyone in the office sees them and can add more. Do not put passwords here.</p></div>
        <div className="flex flex-wrap gap-2.5"><button type="button" onClick={() => start("prompt")} className={gold}>Add a prompt</button><button type="button" onClick={() => start("link")} className={plain}>Add a link</button></div>
      </div>
      {list.length > 0 && <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-3">
        <div role="group" aria-label="Show" className="flex gap-5 text-[15px]">{([["", "All"], ["prompt", "Prompts"], ["link", "Links"]] as const).map(([k, t]) => <button key={k} type="button" aria-pressed={show === k} onClick={() => setShow(k)} className={`border-b-2 pb-1 ${show === k ? "border-gold font-medium" : "border-transparent text-soft hover:text-ink"}`}>{t}</button>)}</div>
        <div className="flex w-full flex-wrap gap-3 md:ml-auto md:w-auto">
          {topics.length > 0 && <select aria-label="Topic" value={picked} onChange={(e) => setTopic(e.target.value)} className={`${input} py-2 text-[14px] md:w-[180px]`}><option value="">Every topic</option>{topics.map((t) => <option key={t} value={t}>{t}</option>)}</select>}
          <input type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Search" aria-label="Search" className={`${input} py-2 text-[14px] md:w-[260px]`} />
        </div>
      </div>}
      {notice && <div className="mb-4"><Message text={notice} bad /></div>}
      {shown.length ? (
        <ul className="grid gap-4">{shown.map((x) => (
          <li key={x.id} className={`${box} px-5 py-4 md:px-6 md:py-5`}>
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0"><h2 className="text-[17px] font-semibold leading-[1.35] [overflow-wrap:anywhere]">{x.title}</h2><p className="mt-0.5 text-[13px] text-soft">{x.kind === "prompt" ? "Prompt" : site(x.url)}{x.topic && ` · ${x.topic}`}</p></div>
              <div className="flex shrink-0 gap-2">
                {x.kind === "link" && <a href={x.url} target="_blank" rel="noopener noreferrer" className={plain}>Open<LuArrowUpRight aria-hidden /></a>}
                <button type="button" onClick={() => copy(x)} aria-label={`Copy ${x.title}`} className={plain}>{copied === x.id ? <LuCheck aria-hidden /> : <LuCopy aria-hidden />}<span className={x.kind === "link" ? "max-sm:hidden" : ""}>{copied === x.id ? "Copied" : "Copy"}</span></button>
              </div>
            </div>
            {x.text && <div className="mt-3"><Prompt text={x.text} /></div>}
            <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-soft"><span>{x.by}, {day(x.at)}</span>{(x.mine || admin) && <><button type="button" onClick={() => { setError(""); setForm({ id: x.id, kind: x.kind, title: x.title, text: x.text, url: x.url, topic: x.topic }); }} className={small}>Change</button><button type="button" onClick={() => drop(x)} className={small}>Delete</button></>}</p>
          </li>
        ))}</ul>
      ) : list.length ? <p className="text-soft">Nothing found.</p> : <Empty title="Nothing here yet" text="Amber's folder is empty. Add the first prompt or link, and she keeps it safe." action="Add a prompt" onAction={() => start("prompt")} />}
      {form && (
        <Dialog wide={form.kind === "prompt"} title={`${form.id === null ? "Add" : "Change"} a ${form.kind}`} onClose={close}>
          <form onSubmit={save} className="grid gap-4">
            {form.kind === "link" && label("Link", <input required autoFocus inputMode="url" autoComplete="off" maxLength={2000} value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://" className={input} />)}
            {label("Name", <input required autoFocus={form.kind === "prompt"} maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder={form.kind === "prompt" ? "Caption for a festival post" : "Free photos of Nepal"} className={input} />)}
            {label(form.kind === "prompt" ? "Prompt" : "Note (optional)", <textarea required={form.kind === "prompt"} rows={form.kind === "prompt" ? 10 : 3} maxLength={form.kind === "prompt" ? 30000 : 1000} value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} className={`${input} resize-y`} />)}
            {label("Topic (optional)", <><input maxLength={40} list="topics" autoComplete="off" value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} placeholder="Design, writing, SEO…" className={input} /><datalist id="topics">{topics.map((t) => <option key={t} value={t} />)}</datalist></>)}
            {error && <Message text={error} bad />}
            <div className="flex gap-2.5"><button disabled={busy} className={gold}>{busy ? "Saving…" : "Save"}</button><button type="button" disabled={busy} onClick={close} className={plain}>Cancel</button></div>
          </form>
        </Dialog>
      )}
    </div>
  );
}
