"use client";

import { Empty } from "./amber-says";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { LuDownload } from "react-icons/lu";
import { removeDownload, shareFile, storeDownload } from "@/app/office/actions";
import { box, call, danger, Dialog, gold, input, Message, pageTitle, plain } from "@/components/admin/ui";
import type { Download } from "@/lib/office/downloads";
import Copy from "./copy";

const size = (bytes: number) => (bytes < 1024 ** 2 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 ** 2).toFixed(1)} MB`);
const day = (time: number) => new Date(time).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kathmandu" });
const kind = (name: string) => name.split(".").pop()!.toUpperCase();
const suggested = ["Company profile", "Templates", "Brand and logos", "Policies", "Forms"];
const Label = ({ text, children }: { text: string; children: React.ReactNode }) => <label className="block text-[14px] font-medium"><span className="mb-1.5 block">{text}</span>{children}</label>;

/** Sends the file while showing how far it is. */
const upload = (file: File, maxMb: number, onPercent: (percent: number) => void) =>
  new Promise<{ id: string }>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", `/office/files/upload?name=${encodeURIComponent(file.name)}`);
    request.upload.onprogress = (e) => e.lengthComputable && onPercent(Math.round((e.loaded / e.total) * 100));
    request.onerror = () => reject(new Error("The upload stopped. Check your internet and try again."));
    request.onload = () => {
      let answer: { id?: string; error?: string } = {};
      try { answer = JSON.parse(request.responseText); } catch { /* not from the office, see below */ }
      if (request.status === 200 && answer.id) return resolve({ id: answer.id });
      reject(new Error(answer.error ?? (request.status === 413 ? `The server does not accept files this big yet. Ask an admin to raise the upload limit to ${maxMb} MB.` : "The upload did not work. Please try again.")));
    };
    request.send(file);
  });

export default function Downloads({ list, departments, level, maxMb, site }: { list: Download[]; departments: { id: number; name: string }[]; level: number; maxMb: number; site: string }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<{ id: number | null; title: string; category: string; about: string; departments: number[] } | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [percent, setPercent] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const sent = useRef<{ file: File; id: string } | null>(null);

  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const found = list.filter((d) => words.every((w) => `${d.title} ${d.category} ${d.about} ${d.file.name}`.toLowerCase().includes(w)));
  const categories = [...new Set(found.map((d) => d.category))];
  const current = form && form.id !== null ? list.find((d) => d.id === form.id) : undefined;
  const open = (value: typeof form) => { setForm(value); setFile(null); setPercent(null); setError(""); sent.current = null; };

  const save = async () => {
    const f = form!;
    setBusy(true);
    setError("");
    try {
      if (file && file.size > maxMb * 1024 ** 2) throw new Error(`This file is too big. The most is ${maxMb} MB.`);
      // The same file is not sent again when only a detail had to be corrected
      if (file && sent.current?.file !== file) sent.current = { file, id: (await upload(file, maxMb, setPercent)).id };
      const r = await call(() => storeDownload(f.id, f, file ? sent.current!.id : null));
      if (!r.ok) throw new Error(r.error);
      open(null);
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    }
    setPercent(null);
    setBusy(false);
  };
  const run = async (work: () => Promise<{ ok: true; value: unknown } | { ok: false; error: string }>, closing = false) => {
    setBusy(true);
    setError("");
    const r = await call(work);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    if (closing) open(null);
    router.refresh();
  };

  return (
    <div className="mx-auto max-w-[1000px]">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div><h1 className={pageTitle}>Downloads</h1><p className="mt-1.5 text-soft">Company files everyone needs, always in their newest version.</p></div>
        {level >= 2 && <button type="button" onClick={() => open({ id: null, title: "", category: "", about: "", departments: [] })} className={gold}>Add a file</button>}
      </div>
      {list.length > 5 && <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search files" aria-label="Search files" className={`${input} mb-6`} />}
      {categories.map((c) => (
        <section key={c} className="mb-8">
          <h2 className="mb-3 text-[18px] font-semibold">{c}</h2>
          <ul className={`${box} divide-y divide-ink/10 overflow-hidden`}>
            {found.filter((d) => d.category === c).map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4">
                <div className="min-w-[200px] flex-1">
                  <p className="font-medium [overflow-wrap:anywhere]">{d.title}</p>
                  {d.about && <p className="text-[14px] text-soft">{d.about}</p>}
                  <p className="mt-0.5 text-[13px] text-soft">{kind(d.file.name)} · {size(d.file.size)} · {day(d.file.at)}{level >= 2 && <> · downloaded {d.count}×{d.departments.length > 0 && <> · only {d.departments.map((x) => departments.find((y) => y.id === x)?.name).filter(Boolean).join(", ")}</>}{d.share && <span className="text-label"> · share link on</span>}</>}</p>
                </div>
                <div className="flex gap-2.5">
                  {level >= 2 && <button type="button" onClick={() => open({ id: d.id, title: d.title, category: d.category, about: d.about, departments: d.departments })} className={plain} aria-label={`Change ${d.title}`}>Change</button>}
                  <a href={`/office/files/${d.id}`} download className={plain} aria-label={`Download ${d.title}`}><LuDownload aria-hidden />Download</a>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {!found.length && (list.length ? <p className={`${box} px-5 py-10 text-center text-soft`}>Nothing found.</p> : <Empty title="No files yet" text={level >= 2 ? "Amber's folder is empty. Add the company profile first." : "Amber's folder is empty. Come back later."} action={level >= 2 && "Add a file"} onAction={() => open({ id: null, title: "", category: "", about: "", departments: [] })} />)}

      {form && (
        <Dialog title={form.id === null ? "Add a file" : form.title || "Change"} onClose={() => open(null)}>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
            <Label text={form.id === null ? `File (up to ${maxMb} MB)` : "New version (optional)"}>
              <input type="file" required={form.id === null} onChange={(e) => { const picked = e.target.files?.[0] ?? null; setFile(picked); if (picked && !form.title) setForm({ ...form, title: picked.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ") }); }} className="block w-full text-[14px] font-normal text-soft file:mr-3 file:cursor-pointer file:rounded-[10px] file:border file:border-solid file:border-ink/20 file:bg-transparent file:px-4 file:py-2 file:text-[14px] file:font-medium file:text-ink" />
            </Label>
            <Label text="Name"><input required maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={input} /></Label>
            <Label text="Category"><input required maxLength={60} list="download-categories" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Company profile" className={input} /></Label>
            <datalist id="download-categories">{[...new Set([...list.map((d) => d.category), ...suggested])].map((c) => <option key={c} value={c} />)}</datalist>
            <Label text="About (optional)"><input maxLength={300} value={form.about} onChange={(e) => setForm({ ...form, about: e.target.value })} className={input} /></Label>
            <fieldset><legend className="mb-1.5 text-[14px] font-medium">Who can see it?</legend>
              <p className="mb-2 text-[13px] text-soft">{form.departments.length ? "Only these departments, and people who manage Downloads." : "Everyone. Choose departments to limit it."}</p>
              <div className="flex flex-wrap gap-x-5 gap-y-2">{departments.map((d) => <label key={d.id} className="flex items-center gap-2 text-[14px]"><input type="checkbox" checked={form.departments.includes(d.id)} onChange={(e) => setForm({ ...form, departments: e.target.checked ? [...form.departments, d.id] : form.departments.filter((x) => x !== d.id) })} className="h-4 w-4 accent-gold" />{d.name}</label>)}</div>
            </fieldset>
            {error && <Message bad text={error} />}
            {percent !== null && <progress value={percent} max={100} aria-label="Upload" className="h-1.5 w-full overflow-hidden rounded-full accent-gold" />}
            <div className="flex flex-wrap gap-2.5"><button disabled={busy} className={gold}>{percent !== null ? `Uploading ${percent}%` : busy ? "Please wait…" : "Save"}</button>{current && level >= 3 && <button type="button" disabled={busy} onClick={() => confirm(`Delete “${current.title}” and all its versions? This cannot be undone.`) && run(() => removeDownload(current.id), true)} className={danger}>Delete</button>}</div>
          </form>
          {current && (
            <div className="mt-6 space-y-5 border-t border-ink/10 pt-5 text-[14px]">
              <div>
                <h3 className="font-medium">Share link</h3>
                <p className="mb-3 mt-1 text-soft">{current.share ? "On. Anyone with this link can download the file, without signing in." : "Off. Turn it on to send this file to a client."}</p>
                {current.share && <input readOnly value={`${site}/share/${current.share}`} onFocus={(e) => e.target.select()} aria-label="Share link" className={`${input} mb-3 text-[13px]`} />}
                <div className="flex gap-2.5">{current.share && <Copy text={`${site}/share/${current.share}`} label="Copy link" />}<button type="button" disabled={busy} onClick={() => run(() => shareFile(current.id, !current.share))} className={plain}>{current.share ? "Turn off" : "Turn on"}</button></div>
              </div>
              {current.older.length > 0 && <div><h3 className="mb-1.5 font-medium">Older versions</h3><ul>{current.older.map((v) => <li key={v.version} className="flex justify-between gap-4 py-1"><span className="min-w-0 truncate text-soft">{day(v.at)} · {v.name}</span><a href={`/office/files/${current.id}?v=${v.version}`} download className="shrink-0 text-label hover:underline">Download</a></li>)}</ul></div>}
            </div>
          )}
        </Dialog>
      )}
    </div>
  );
}
