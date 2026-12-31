"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { LuPaperclip, LuX } from "react-icons/lu";
import { addDownload, dropDraft, dropEmailFile, keepDraft, keepTemplate, sendDraft, writeAgain } from "@/app/office/actions";
import RichText from "@/components/admin/rich-text";
import { box, call, danger, Dialog, gold, input, Message, pageTitle, plain } from "@/components/admin/ui";
import type { Email, EmailFile, EmailInput, Writing } from "@/lib/office/emails";
import { HostingerInbox, inlineLink } from "./hostinger";

const size = (bytes: number) => (bytes < 1024 ** 2 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 ** 2).toFixed(1)} MB`);
const Label = ({ text, children }: { text: string; children: React.ReactNode }) => <div className="block text-[14px] font-medium"><span className="mb-1.5 block">{text}</span>{children}</div>;
const split = (value: string) => value.split(/[,;\s]+/).map((v) => v.trim()).filter(Boolean);
const looksRight = (v: string) => /^[^\s@,;<>"']+@[^\s@,;<>"']+\.[^\s@,;<>"']+$/.test(v);

/** Addresses as small tags. Type a name to find a client. */
function People({ label, value, onChange, clients }: { label: string; value: string; onChange: (value: string) => void; clients: Writing["clients"] }) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const list = split(value);
  const add = (more: string) => { onChange([...new Set([...list, ...split(more)])].join(", ")); setText(""); };
  const word = text.trim().toLowerCase();
  const found = word ? clients.filter((c) => `${c.name} ${c.email}`.toLowerCase().includes(word) && !split(c.email).every((m) => list.includes(m))).slice(0, 6) : [];
  return (
    <div className="relative">
      <div className={`${input} flex min-h-[46px] flex-wrap items-center gap-1.5 !py-1.5 focus-within:border-gold`}>
        {list.map((a) => <span key={a} className={`inline-flex max-w-full items-center gap-1.5 rounded-[7px] px-2 py-1 text-[14px] ${looksRight(a) ? "bg-ink/10" : "bg-red-500/15 text-red-500"}`}><span className="truncate">{a}</span><button type="button" aria-label={`Remove ${a}`} onClick={() => onChange(list.filter((x) => x !== a).join(", "))} className="hover:text-label"><LuX className="text-[13px]" /></button></span>)}
        <input aria-label={label} type="text" inputMode="email" autoComplete="off" value={text} placeholder={list.length ? "" : "Name of a client, or an email address"} onFocus={() => setOpen(true)} onChange={(e) => { setText(e.target.value); setOpen(true); if (/[,;]\s*$/.test(e.target.value)) add(e.target.value); }} onKeyDown={(e) => { if (e.key === "Enter" && text.trim()) { e.preventDefault(); if (found.length && !text.includes("@")) add(found[0].email); else add(text); } if (e.key === "Backspace" && !text && list.length) onChange(list.slice(0, -1).join(", ")); }} onBlur={() => { setTimeout(() => setOpen(false), 150); if (text.includes("@")) add(text); else if (text.trim()) add(found.length === 1 ? found[0].email : text); }} className="min-w-[180px] flex-1 bg-transparent py-1 outline-none placeholder:text-soft/70" />
      </div>
      {open && found.length > 0 && <ul className={`${box} absolute inset-x-0 top-full z-20 mt-1 overflow-hidden shadow-lg`}>{found.map((c) => <li key={c.id}><button type="button" onMouseDown={(e) => { e.preventDefault(); add(c.email); }} className="block w-full px-4 py-2.5 text-left text-[14px] hover:bg-ink/5">{c.name}<span className="block text-[13px] text-soft">{c.email}</span></button></li>)}</ul>}
    </div>
  );
}

const send = (email: number, file: File, inside: boolean, onPercent: (p: number) => void) => new Promise<EmailFile>((resolve, reject) => {
  const r = new XMLHttpRequest();
  r.open("POST", `/office/email-file/upload?email=${email}&name=${encodeURIComponent(file.name)}${inside ? "&inside=1" : ""}`);
  r.upload.onprogress = (e) => e.lengthComputable && onPercent(Math.round((e.loaded / e.total) * 100));
  r.onerror = () => reject(new Error("The upload stopped. Check your internet and try again."));
  r.onload = () => { let a: EmailFile & { error?: string } | null = null; try { a = JSON.parse(r.responseText); } catch { /* not from the office */ } if (r.status === 200 && a) resolve(a); else reject(new Error(a?.error ?? (r.status === 413 ? "This file is too big." : "The upload did not work. Please try again."))); };
  r.send(file);
});

export function Compose({ email, start, options: o, downloads }: { email: Email | null; /** For a new one */ start?: Partial<EmailInput>; options: Writing; downloads: { id: number; title: string; name: string; size: number }[] }) {
  const router = useRouter();
  const [v, setV] = useState<EmailInput>({ sender: (o.senders.find((s) => s.id === (email?.senderId ?? o.last)) ?? o.senders[0])?.id ?? null, to: email?.to ?? start?.to ?? "", cc: email?.cc ?? "", subject: email?.subject ?? start?.subject ?? "", html: email?.html ?? start?.html ?? "" });
  const [cc, setCc] = useState(Boolean(email?.cc));
  const [files, setFiles] = useState(email?.files ?? []);
  const [editor, setEditor] = useState(0); // a new number starts the editor again, with another text
  const [percent, setPercent] = useState<number | null>(null);
  const [saved, setSaved] = useState<"" | "saving" | "saved" | "error">("");
  const [error, setError] = useState(email?.state === "failed" ? `Not sent. ${email.problem}` : email?.state === "unsure" ? "The connection broke while sending. Look in your own copy first: if it is there, it was sent." : "");
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState(false);
  const [template, setTemplate] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [over, setOver] = useState(false);
  const id = useRef<number | null>(email?.id ?? null);
  const latest = useRef(v);
  latest.current = v;
  const line = useRef<Promise<unknown>>(Promise.resolve());
  const dirty = useRef(false);
  const done = useRef(false);

  // One after the other, so the first save makes the draft and the next ones change it
  const save = useCallback(() => {
    const work = line.current.then(async () => {
      if (done.current) return id.current;
      dirty.current = false;
      setSaved("saving");
      const r = await call(() => keepDraft(id.current, latest.current));
      if (!r.ok) { dirty.current = true; setSaved("error"); setError(r.error); return null; }
      if (id.current === null) { id.current = r.value; /* Past Next.js, otherwise it opens the draft from the server again and the newest letters are lost */ History.prototype.replaceState.call(window.history, window.history.state, "", `/office/email/${r.value}`); }
      setSaved("saved");
      return r.value;
    });
    line.current = work.catch(() => null);
    return work;
  }, []);
  const change = (part: Partial<EmailInput>) => { dirty.current = true; setSaved(""); setV((x) => ({ ...x, ...part })); };
  useEffect(() => { if (!dirty.current) return; const t = setTimeout(save, 1200); return () => clearTimeout(t); }, [v, save]);
  useEffect(() => { const warn = (e: BeforeUnloadEvent) => { if (dirty.current && !done.current) e.preventDefault(); }; window.addEventListener("beforeunload", warn); return () => window.removeEventListener("beforeunload", warn); }, []);

  const upload = async (file: File, inside: boolean): Promise<EmailFile | null> => {
    setError("");
    try {
      if (file.size > o.maxMb * 1024 ** 2) throw new Error(`“${file.name}” is too big. All files together can be ${o.maxMb} MB.`);
      const to = id.current ?? (await save());
      if (!to) return null;
      setPercent(0);
      const made = await send(to, file, inside, setPercent);
      setFiles((f) => [...f, made]);
      return made;
    } catch (e) { setError((e as Error).message); return null; } finally { setPercent(null); }
  };
  const addFiles = async (list: FileList | null) => { for (const f of [...(list ?? [])]) if (!(await upload(f, false))) break; };
  const attached = files.filter((f) => !f.inside);
  const used = files.reduce((t, f) => t + f.size, 0);
  const sender = o.senders.find((s) => s.id === v.sender);

  const go = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const bad = [...split(v.to), ...split(v.cc)].find((a) => !looksRight(a));
    if (!v.to) return setError("Write who the email goes to.");
    if (bad) return setError(`Check the email address “${bad}”.`);
    const words = v.html.replace(/<[^>]+>/g, " ");
    if (!attached.length && /\b(attached|attachment|enclosed)\b/i.test(words) && !confirm("Your text mentions an attachment, but no file is added. Send it anyway?")) return;
    setBusy(true); setError("");
    const draft = await save();
    if (!draft) return setBusy(false);
    done.current = true;
    const r = await call(() => sendDraft(draft, latest.current));
    if (r.ok && r.value.state === "sent") return router.push(`/office/email/${draft}`);
    done.current = false;
    setBusy(false);
    setError(!r.ok ? r.error : r.value.state === "unsure" ? "The connection broke while sending. Look in your own copy first: if it is there, it was sent." : `Not sent. ${r.value.problem}`);
  };
  if (!o.senders.length) return <div className="mx-auto max-w-[900px]"><h1 className={pageTitle}>Email</h1><p className="mt-4">No address is ready yet. An admin adds the password of the mailbox under Settings → Email addresses, and can give you an address of your own.</p></div>;
  return (
    <div className="mx-auto max-w-[900px]">
      <p className="mb-3 text-[14px]"><Link href="/office/email" className="text-soft hover:text-label">← Email</Link></p>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className={pageTitle}>Write an email</h1><span className="text-[13px] text-soft" aria-live="polite">{{ "": "", saving: "Saving…", saved: "Draft saved", error: "Not saved" }[saved]}</span></div>
      <form onSubmit={go} className={`${box} grid gap-5 p-5 md:p-7 ${over ? "border-gold" : ""}`} onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setOver(true); } }} onDragLeave={() => setOver(false)} onDrop={(e) => { setOver(false); if (e.defaultPrevented || !e.dataTransfer.files.length) return; e.preventDefault(); addFiles(e.dataTransfer.files); }}>
        <div className="grid gap-5 md:grid-cols-2">
          <Label text="From"><select aria-label="From" value={v.sender ?? ""} onChange={(e) => change({ sender: Number(e.target.value) })} className={input}>{o.senders.map((s) => <option key={s.id} value={s.id}>{s.address}</option>)}</select></Label>
          {o.templates.length > 0 && <Label text="Template"><select aria-label="Template" value="" onChange={(e) => { const t = o.templates.find((x) => x.id === Number(e.target.value)); if (!t || (v.html && !confirm("Replace your text with the template?"))) return; change({ subject: t.subject || v.subject, html: t.html }); setEditor(editor + 1); }} className={input}><option value="">Start from a template</option>{o.templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Label>}
        </div>
        <Label text="To"><People label="To" value={v.to} onChange={(to) => change({ to })} clients={o.clients} /></Label>
        {cc ? <Label text="CC"><People label="CC" value={v.cc} onChange={(c) => change({ cc: c })} clients={o.clients} /></Label> : <button type="button" onClick={() => setCc(true)} className="-mt-3 justify-self-start text-[13px] text-soft underline underline-offset-4 hover:text-label">Add CC</button>}
        <Label text="Subject"><input aria-label="Subject" required maxLength={200} value={v.subject} onChange={(e) => change({ subject: e.target.value })} className={input} /></Label>
        <Label text="Text"><div className="font-normal"><RichText key={editor} value={v.html} onChange={(html) => change({ html })} canUpload label="Text" onPicture={async (f) => { const made = await upload(f, true); return made ? `/office/email-file/${made.id}` : null; }} /></div></Label>
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <label className={`${plain} cursor-pointer`}><LuPaperclip /> Attach files<input type="file" multiple className="sr-only" onChange={(e) => { const list = e.target.files; addFiles(list).then(() => { e.target.value = ""; }); }} /></label>
            {downloads.length > 0 && <button type="button" onClick={() => setPicking(true)} className={plain}>From Downloads</button>}
            <span className="text-[13px] text-soft">{percent !== null ? `Uploading… ${percent}%` : used ? `${size(used)} of ${o.maxMb} MB` : `Or drop them here. ${o.maxMb} MB at most.`}</span>
          </div>
          {attached.length > 0 && <ul className="mt-3 flex flex-wrap gap-2">{attached.map((f) => <li key={f.id} className="flex max-w-full items-center gap-2 rounded-[8px] border border-ink/15 px-3 py-2 text-[14px]"><span className="truncate">{f.name}</span><span className="shrink-0 text-[13px] text-soft">{size(f.size)}</span><button type="button" aria-label={`Remove ${f.name}`} onClick={async () => { const r = await call(() => dropEmailFile(f.id)); if (r.ok) setFiles((x) => x.filter((y) => y.id !== f.id)); else setError(r.error); }} className="shrink-0 text-soft hover:text-red-500"><LuX /></button></li>)}</ul>}
        </div>
        {sender && <Signature html={sender.signature} />}
        {error && <Message text={error} bad />}
        {o.test && <p className="text-[13px] text-soft">This is the test site, but the email really goes out.</p>}
        <div className="flex flex-wrap items-center gap-3">
          <button disabled={busy || percent !== null} className={gold}>{busy ? "Sending…" : "Send email"}</button>
          <button type="button" onClick={() => { setNote(""); setTemplate(v.subject); }} className={plain}>Save as template</button>
          {(!email || email.state === "draft") && <button type="button" disabled={busy} onClick={async () => { if (!confirm("Delete this draft?")) return; await line.current; done.current = true; if (id.current) { const r = await call(() => dropDraft(id.current!)); if (!r.ok) { done.current = false; return setError(r.error); } } router.push("/office/email?tab=drafts"); router.refresh(); }} className={danger}>Delete draft</button>}
          {note && <span className="text-[14px] text-label">{note}</span>}
        </div>
      </form>
      {picking && <Dialog title="From Downloads" onClose={() => setPicking(false)}><ul className="divide-y divide-ink/10">{downloads.map((d) => <li key={d.id}><button type="button" onClick={async () => { setPicking(false); setError(""); const to = id.current ?? (await save()); if (!to) return; const r = await call(() => addDownload(to, d.id)); if (r.ok) setFiles((f) => [...f, r.value]); else setError(r.error); }} className="block w-full py-3 text-left hover:text-label">{d.title}<span className="block text-[13px] text-soft">{d.name}, {size(d.size)}</span></button></li>)}</ul></Dialog>}
      {template !== null && <Dialog title="Save as template" onClose={() => setTemplate(null)}><form className="grid gap-4" onSubmit={async (e) => { e.preventDefault(); e.stopPropagation(); const r = await call(() => keepTemplate({ name: template, subject: v.subject, html: v.html })); setTemplate(null); if (r.ok) setNote("Template saved."); else setError(r.error); }}><label className="block text-[14px] font-medium"><span className="mb-1.5 block">Name of the template</span><input required autoFocus maxLength={80} value={template} onChange={(e) => setTemplate(e.target.value)} className={input} /></label><p className="text-[13px] text-soft">Everyone who writes emails can use it. The subject and the text are saved, without pictures and files. The same name replaces the old one.</p><button className={gold}>Save</button></form></Dialog>}
    </div>
  );
}

/** Shown as it goes out. The copy for Hostinger uses the pictures on the website. */
function Signature({ html }: { html: string }) {
  const [copied, setCopied] = useState("");
  const copy = async () => {
    const full = html.replaceAll('src="/images/', 'src="https://www.griffitystudios.com/images/');
    try { await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([full], { type: "text/html" }), "text/plain": new Blob([full], { type: "text/plain" }) })]); setCopied("Copied. Paste it under Settings → Signature in Hostinger."); } catch { setCopied("Your browser did not allow copying."); }
  };
  return (
    <details className="rounded-[10px] border border-ink/15 px-4 py-3">
      <summary className="cursor-pointer text-[14px] font-medium">Signature, added by itself</summary>
      <div className="mt-3 overflow-x-auto rounded-[8px] bg-white px-5 pb-5" dangerouslySetInnerHTML={{ __html: html }} />
      <button type="button" onClick={copy} className="mt-3 text-[13px] text-soft underline underline-offset-4 hover:text-label">Copy it for Hostinger</button>{copied && <span className="ml-3 text-[13px] text-label">{copied}</span>}
    </details>
  );
}

/** Under an email that left the office. The own copy and the client's email are two separate things. */
function Missing({ own }: { own: string }) {
  return (
    <div className="mt-4 grid gap-3 px-1 text-[14px] text-soft">
      {own && <p><span className="font-medium text-ink">No copy in your own inbox?</span> Look in Spam first. If it is not there, your address {own} may be wrong, or the email came back. <HostingerInbox text="Check the Hostinger inbox" /> or <Link href="/office/email?change=1" className={inlineLink}>change my address</Link>.</p>}
      <p><span className="font-medium text-ink">The client did not get it?</span> Check their address above. If it was wrong, an email called “Undelivered” or “Mail delivery failed” is usually in the Hostinger inbox. <HostingerInbox text="Check the Hostinger inbox" /></p>
      <p className="text-[13px]">Only people with the password of info@griffitystudios.com can open that inbox. No access? Ask an admin.</p>
    </div>
  );
}

export function EmailView({ email: e, copyAt }: { email: Email; /** Only for admins */ copyAt: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const attached = e.files.filter((f) => !f.inside);
  const when = new Date(e.at).toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kathmandu" });
  const again = async () => { setBusy(true); setError(""); const r = await call(() => writeAgain(e.id)); setBusy(false); if (r.ok) router.push(`/office/email/${r.value}`); else setError(r.error); };
  const where = e.mine ? `Look in your own copy${e.ownCopy ? `, ${e.ownCopy}` : ""}.` : copyAt ? `Look in ${copyAt}.` : "Ask an admin.";
  return (
    <div className="mx-auto max-w-[900px]">
      <p className="mb-3 text-[14px]"><Link href="/office/email" className="text-soft hover:text-label">← Email</Link></p>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4"><h1 className={`${pageTitle} min-w-0 [overflow-wrap:anywhere]`}>{e.subject}</h1><button type="button" disabled={busy} onClick={again} className={plain}>{busy ? "Copying…" : "Use again"}</button></div>
      {error && <div className="mb-4"><Message text={error} bad /></div>}
      {e.state !== "sent" && <div className="mb-4"><Message bad={e.state !== "sending"} text={e.state === "sending" ? "It is being sent." : e.state === "unsure" ? `The connection broke while sending. ${where} If it is there, it was sent.` : `Not sent. ${e.problem}`} /></div>}
      <div className={`${box} overflow-hidden`}>
        <dl className="grid gap-x-5 gap-y-1.5 border-b border-ink/10 px-5 py-4 text-[14px] sm:grid-cols-[80px_minmax(0,1fr)] md:px-7">
          {[["From", `${e.sender}${e.mine ? "" : `, by ${e.by}`}`], ["To", e.to], ["CC", e.cc], ["Your copy", e.ownCopy], ["Sent", when]].filter(([, x]) => x).map(([k, x]) => <div key={k} className="contents"><dt className="text-soft">{k}</dt><dd className="[overflow-wrap:anywhere]">{x}</dd></div>)}
        </dl>
        <div className="editor px-5 py-5 md:px-7" dangerouslySetInnerHTML={{ __html: e.html }} />
        {attached.length > 0 && <div className="border-t border-ink/10 px-5 py-4 md:px-7"><ul className="flex flex-wrap gap-2">{attached.map((f) => <li key={f.id} className="max-w-full rounded-[8px] border border-ink/15 px-3 py-2 text-[14px]">{f.here ? <a href={`/office/email-file/${f.id}`} className="hover:text-label">{f.name} <span className="text-[13px] text-soft">{size(f.size)}</span></a> : <span className="text-soft">{f.name}</span>}</li>)}</ul><p className="mt-2.5 text-[13px] text-soft">{e.filesGone ? `The files were deleted here after 90 days. ${where}` : "Files stay here for 90 days. The text stays."}</p></div>}
      </div>
      {(e.state === "sent" || e.state === "unsure") && <Missing own={e.mine ? e.ownCopy : ""} />}
    </div>
  );
}
