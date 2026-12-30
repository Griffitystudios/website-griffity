"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { cancelPaper, deletePaper, emailPaper, finishPaper, newPaperVersion, savePaperDraft, sharePaper, signPaperDoc, unsignPaperDoc } from "@/app/office/actions";
import { box, call, danger, Dialog, gold, input, Message, pageTitle, plain } from "@/components/admin/ui";
import { enough, kindNames, openParts, result, type Body, type Fact, type Look, type Decision, type Director, type DocInput, type Signer, type Todo, type Topic } from "@/lib/office/doc-words";
import type { Doc, DocTools } from "@/lib/office/docs";
import { dateLine } from "@/lib/nepali";
import DatePick, { DateLook } from "./date-pick";
import { DocChat } from "./docs";
import { Label, Tick } from "./form";
import RichEditor from "./rich-editor";

type Set = (part: Partial<Body>) => void;
const small = `${input} !py-2 text-[14.5px]`;
const link = "text-label underline underline-offset-4";
const drop = "shrink-0 rounded-[7px] px-2 py-1.5 text-[13px] text-soft hover:text-red-500";
const when = (at: number) => new Date(at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kathmandu" });
const Part = ({ title, about, children }: { title: string; about?: string; children: React.ReactNode }) => <section className={`${box} p-5 md:p-7`}><h2 className="text-[17px] font-semibold">{title}</h2>{about && <p className="mt-1 text-[14px] text-soft">{about}</p>}<div className="mt-4">{children}</div></section>;

/** One line of a list, with a button to take it out */
const change = <T,>(list: T[], i: number, part: Partial<T>) => list.map((x, n) => (n === i ? { ...x, ...part } : x));
const without = <T,>(list: T[], i: number) => list.filter((_, n) => n !== i);

/** A name from the office, or typed by hand */
function Who({ user, name, people, label, onChange, locked }: { user: number | null; name: string; people: DocTools["people"]; label: string; onChange: (user: number | null, name: string) => void; locked: boolean }) {
  const [typed, setTyped] = useState(user === null && Boolean(name));
  if (typed || (user === null && name)) return <span className="flex items-center gap-1"><input aria-label={label} disabled={locked} value={name} maxLength={120} placeholder="Name" onChange={(e) => onChange(null, e.target.value)} className={small} />{!locked && <button type="button" onClick={() => { setTyped(false); onChange(null, ""); }} className={drop}>List</button>}</span>;
  return <select aria-label={label} disabled={locked} value={user ?? ""} onChange={(e) => { if (e.target.value === "other") return setTyped(true); const p = people.find((x) => x.id === Number(e.target.value)); onChange(p?.id ?? null, p?.name ?? ""); }} className={small}><option value="">Choose a person</option>{user !== null && !people.some((p) => p.id === user) && <option value={user}>{name}</option>}{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}<option value="other">Someone else…</option></select>;
}

export default function DocScreen({ doc: d, tools: o, me }: { doc: Doc; tools: DocTools; me: number }) {
  const router = useRouter();
  const [v, setV] = useState<DocInput>({ day: d.day, style: d.style, title: d.title, client: d.client, department: d.department, html: d.html, body: d.body, seen: d.seen });
  const [saved, setSaved] = useState<"" | "waiting" | "saving" | "saved" | "error">("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [window, setWindow] = useState<"finish" | "chat" | "cancel" | null>(null);
  const [sign, setSign] = useState(false);
  const [reason, setReason] = useState("");
  const locked = d.state === "done" || !d.mayWrite;
  const latest = useRef(v), seen = useRef(d.seen), dirty = useRef(false), timer = useRef<ReturnType<typeof setTimeout> | null>(null), line = useRef(Promise.resolve(true));
  const b = v.body;

  // Saves by itself a moment after the last change. One at a time, so an older one never comes in last.
  const save = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    line.current = line.current.then(async () => {
      if (!dirty.current) return true;
      dirty.current = false; setSaved("saving");
      const r = await call(() => savePaperDraft(d.id, { ...latest.current, seen: seen.current }));
      if (!r.ok) { dirty.current = true; setSaved("error"); setError(r.error); return false; }
      seen.current = r.value; setError(""); if (!dirty.current) setSaved("saved");
      return true;
    });
    return line.current;
  }, [d.id]);
  const set = useCallback((part: Partial<DocInput>) => {
    if (locked) return;
    latest.current = { ...latest.current, ...part }; setV(latest.current);
    dirty.current = true; setSaved("waiting");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(save, 1200);
  }, [locked, save]);
  const setBody: Set = (part) => set({ body: { ...latest.current.body, ...part } });
  useEffect(() => {
    const leaving = (e: BeforeUnloadEvent) => { if (dirty.current) e.preventDefault(); };
    addEventListener("beforeunload", leaving);
    return () => { removeEventListener("beforeunload", leaving); if (dirty.current) save(); };
  }, [save]);

  const run = async <T,>(work: () => Promise<{ ok: true; value: T } | { ok: false; error: string }>, then?: (value: T) => void) => {
    if (busy) return;
    setBusy(true); setError("");
    if (!(await save())) return setBusy(false);
    const r = await call(work);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    if (then) then(r.value); else router.refresh();
    setWindow(null);
  };
  const look = async () => { const tab = globalThis.open("", "_blank"); if (await save()) { if (tab) tab.location.href = `/office/pdf/document?id=${d.id}`; } else tab?.close(); };
  const picture = async (file: File) => {
    setError("");
    const r = await fetch(`/office/doc-file/upload?doc=${d.id}&name=${encodeURIComponent(file.name || "picture.png")}`, { method: "POST", body: file }).catch(() => null);
    const a = (await r?.json().catch(() => null)) as { src?: string; error?: string } | null;
    if (a?.src) return a.src;
    setError(a?.error ?? "The picture did not arrive. Check your internet and try again.");
    return null;
  };
  const editor = (value: string, onChange: (html: string) => void, label: string, isSmall = false) => <RichEditor value={value} onChange={onChange} label={label} onPicture={picture} small={isSmall} locked={locked} />;
  const kind = kindNames[d.kind], mine = signersIn(d).some((s) => s.user === me);

  return (
    <div className="mx-auto max-w-[1000px]">
      <p className="mb-3 text-[14px]"><Link href={kind.href} className="text-soft hover:text-label">← {kind.many}</Link></p>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0"><h1 className={`${pageTitle} [overflow-wrap:anywhere]`}>{d.number || (d.kind === "letter" ? (b.look ? b.subject || "New paper" : "New letter") : d.kind === "minutes" ? "New minutes" : "New board meeting")}</h1>
          <p className="mt-1.5 text-soft">{d.version > 1 && `Version ${d.version} · `}{d.state === "draft" ? `Draft by ${d.by}` : d.title}{d.cancelled !== null && ` · Cancelled: ${d.cancelled}`}</p>
          {d.versions.length > 1 && <p className="mt-1 text-[13px] text-soft">{d.versions.filter((x) => x.id !== d.id).map((x) => <Link key={x.id} href={`${kind.href}/${x.id}`} className={`${link} mr-3`}>Version {x.version}{x.draft && ", draft"}</Link>)}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {!locked && <span aria-live="polite" className={`text-[13px] ${saved === "error" ? "text-red-500" : "text-soft"}`}>{saved === "saving" || saved === "waiting" ? "Saving…" : saved === "saved" ? "Saved" : saved === "error" ? "Not saved" : ""}</span>}
          {d.state === "draft" ? <button type="button" onClick={look} className={plain}>Look at it</button> : <a href={`/office/pdf/document?id=${d.id}`} className={plain}>PDF</a>}
          {d.state === "draft" && d.mayWrite && <button type="button" disabled={busy} onClick={() => { setError(""); setWindow("finish"); }} className={gold}>Finish</button>}
          {d.state === "done" && d.mayWrite && <button type="button" disabled={busy} onClick={() => run(() => newPaperVersion(d.id), (id) => router.push(`${kind.href}/${id}`))} className={plain}>Correct it</button>}
        </div>
      </div>
      {error && !window && <div className="mb-5"><Message bad text={error} /></div>}

      {d.state === "done" && (
        <div className="mb-5 grid gap-5 md:grid-cols-2">
          <Part title="Signatures">
            <ul className="space-y-2 text-[14.5px]">{signersIn(d).map((s, i) => { const x = d.signs.find((y) => y.user === s.user); return <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-3"><span>{s.name || "By hand"}<span className="block text-[13px] text-soft">{s.role}</span></span><span className="text-[13px] text-soft">{x ? <>Signed {dateLine(x.day, "en")}{x.mine && d.cancelled === null && <> <button type="button" disabled={busy} onClick={() => run(() => unsignPaperDoc(d.id))} className="underline underline-offset-4 hover:text-label">Take it off</button></>}</> : s.user ? "Not signed yet" : "Signs on paper"}</span></li>; })}</ul>
            {!signersIn(d).length && <p className="text-[14px] text-soft">Nobody has to sign this.</p>}
            {d.maySign && (o.signature ? <button type="button" disabled={busy} onClick={() => run(() => signPaperDoc(d.id))} className={`${gold} mt-4`}>Add my signature</button> : <p className="mt-4 text-[14px]"><Link href="/office/account" className={link}>Add your signature under My account first</Link></p>)}
          </Part>
          <Part title="Share">
            {d.mayWrite && d.cancelled === null && <>
              <div className="flex flex-wrap gap-2.5">
                {o.email && <button type="button" disabled={busy} onClick={() => run(() => emailPaper(d.id), (id) => router.push(`/office/email/${id}`))} className={gold}>Send by email</button>}
                <button type="button" disabled={busy} onClick={() => setWindow("chat")} className={plain}>WhatsApp</button>
                {d.kind !== "board" && d.client !== null && <button type="button" disabled={busy} onClick={() => run(() => sharePaper(d.id, !d.shared))} className={plain}>{d.shared ? "Hide from the client" : "Share with client"}</button>}
              </div>
              <p className="mt-3 text-[13px] text-soft">{d.kind === "board" ? "Board papers are never shown in a client portal." : d.client === null ? "No client is chosen, so it cannot be shown in a portal." : d.shared ? "The client sees it in the portal." : o.portal ? "“Share with client” shows it in the client's portal." : "This client has no portal login yet. You can make one on the page of the client."}</p>
            </>}
            {d.kind === "minutes" && d.shared && <p className={`mt-3 text-[14.5px] font-medium ${d.answer === "no" ? "text-red-500" : d.answer === "yes" ? "text-label" : ""}`}>{d.answer === "yes" ? `The client confirmed it, ${when(d.answerAt!)}` : d.answer === "no" ? `The client says: ${d.answerNote}` : "The client has not answered yet."}</p>}
            {d.sent.length > 0 && <ul className="mt-4 divide-y divide-ink/10 border-t border-ink/10 text-[13.5px]">{d.sent.slice(0, 8).map((s, i) => <li key={i} className="flex flex-wrap justify-between gap-x-3 py-2"><span className="[overflow-wrap:anywhere]">{s.way === "email" ? `${s.state === "sent" ? "Emailed to" : s.state === "sending" ? "Sending to" : s.state === "unsure" ? "Not sure if it reached" : "Not sent to"} ${s.to}` : s.way === "whatsapp" ? `Opened in WhatsApp for ${s.to}` : s.way === "portal" ? "Shown in the portal" : "Hidden from the portal"}</span><span className="text-soft">{s.by}, {when(s.at)}</span></li>)}</ul>}
          </Part>
        </div>
      )}

      <fieldset disabled={locked} className="grid min-w-0 gap-5">
        <Part title={d.kind === "letter" ? (b.look ? "The paper" : "The letter") : d.kind === "minutes" ? "The meeting" : "The board meeting"}>
          <div className="grid gap-5 md:grid-cols-2">
            {d.kind === "minutes" && <div className="md:col-span-2"><Label text="Meeting"><input value={v.title} maxLength={200} onChange={(e) => set({ title: e.target.value })} placeholder="Weekly team meeting" className={input} /></Label></div>}
            <DatePick label="Date" value={v.day} onChange={(day) => day && set({ day })} disabled={locked} />
            <DateLook value={v.style} onChange={(style) => set({ style })} day={v.day} disabled={locked} />
            {d.kind === "letter" ? <>
              <Label text={b.look ? "Who it is for" : "To"} help={b.look ? "For the list and for emails. The name on the paper is in the lines and the text below." : "The first line is the name. Company and address below it."}><textarea rows={b.look ? 2 : 4} value={b.to} maxLength={600} onChange={(e) => setBody({ to: e.target.value })} className={input} /></Label>
              <div className="grid content-start gap-5"><Client doc={v} tools={o} onChange={(client) => { const c = o.clients.find((x) => x.id === client); set({ client, ...(c && !b.to.trim() && { body: { ...latest.current.body, to: [c.contact, c.name, c.address].filter(Boolean).join("\n") } }) }); }} /><Label text={b.look ? "Big title" : "Subject"}><input value={b.subject} maxLength={200} onChange={(e) => setBody({ subject: e.target.value })} className={input} /></Label></div>
            </> : <>
              <div className="grid grid-cols-2 gap-4"><Label text={d.kind === "board" ? "Started at" : "From"}><input type="time" value={b.start} onChange={(e) => setBody({ start: e.target.value })} className={input} /></Label><Label text={d.kind === "board" ? "Ended at" : "Until"}><input type="time" value={b.finish} onChange={(e) => setBody({ finish: e.target.value })} className={input} /></Label></div>
              <Label text="Place"><input value={b.place} maxLength={300} onChange={(e) => setBody({ place: e.target.value })} className={input} /></Label>
            </>}
            {d.kind === "letter" && <Label text="Look of the paper"><select value={b.look} onChange={(e) => setBody({ look: e.target.value as Look })} className={input}><option value="">Letter</option><option value="title">Big title with lines under it</option><option value="wide">Certificate, landscape</option></select></Label>}
            {d.kind === "minutes" && <>
              <Client doc={v} tools={o} onChange={(client) => set({ client })} />
              <div className="grid grid-cols-2 gap-4"><Label text="Led by"><input value={b.lead} maxLength={160} onChange={(e) => setBody({ lead: e.target.value })} className={input} /></Label><Label text="Written by"><input value={b.writer} maxLength={160} onChange={(e) => setBody({ writer: e.target.value })} className={input} /></Label></div>
              <Label text="Who came"><textarea rows={2} value={b.came} maxLength={1000} onChange={(e) => setBody({ came: e.target.value })} className={input} /></Label>
              <Label text="Who could not come (optional)"><textarea rows={2} value={b.away} maxLength={600} onChange={(e) => setBody({ away: e.target.value })} className={input} /></Label>
            </>}
            {d.kind === "board" && <>
              <Label text="Meeting no"><input value={b.no} maxLength={40} onChange={(e) => setBody({ no: e.target.value })} className={input} /></Label>
              <Label text="Chairperson"><input value={b.chair} maxLength={160} onChange={(e) => setBody({ chair: e.target.value })} className={input} /></Label>
              <DatePick label="Notice sent on" value={b.notice} onChange={(notice) => setBody({ notice })} optional disabled={locked} />
            </>}
            {o.departments.length > 1 && d.version === 1 && <Label text="Department" help="It is part of the reference number."><select value={v.department ?? ""} onChange={(e) => set({ department: Number(e.target.value) })} className={input}>{v.department === null && <option value="">Choose</option>}{o.departments.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Label>}
            <Label text="Headings on the paper"><select value={b.np ? "np" : "en"} onChange={(e) => setBody({ np: e.target.value === "np" })} className={input}><option value="en">English</option><option value="np">नेपाली</option></select></Label>
          </div>
        </Part>

        {d.kind === "letter" && b.look && <Facts list={b.facts} set={(facts) => setBody({ facts })} day={dateLine(v.day, v.style)} locked={locked} />}
        {d.kind === "letter" && editor(v.html, (html) => set({ html }), b.look ? "Text of the paper" : "Letter")}
        {d.kind === "minutes" && <Topics list={b.topics} set={(topics) => setBody({ topics })} editor={editor} locked={locked} />}
        {d.kind === "minutes" && <Todos list={b.todo} set={(todo) => setBody({ todo })} people={o.people} locked={locked} project={o.project} />}
        {d.kind === "board" && <Directors list={b.directors} set={(directors) => setBody({ directors })} people={o.people} locked={locked} />}
        {d.kind === "board" && <Part title="Since last time" about="What was decided at the last meeting, and what happened with it.">
          <div className="grid gap-2.5">{b.last.map((l, i) => <div key={i} className="grid items-center gap-2 sm:grid-cols-[1fr_1fr_auto]"><input aria-label={`Decided last time ${i + 1}`} value={l.decided} maxLength={300} placeholder="Decided last time" onChange={(e) => setBody({ last: change(b.last, i, { decided: e.target.value }) })} className={small} /><input aria-label={`What happened since ${i + 1}`} value={l.since} maxLength={300} placeholder="What happened since" onChange={(e) => setBody({ last: change(b.last, i, { since: e.target.value }) })} className={small} />{!locked && <button type="button" onClick={() => setBody({ last: without(b.last, i) })} className={drop}>Remove</button>}</div>)}</div>
          {!locked && <button type="button" onClick={() => setBody({ last: [...b.last, { decided: "", since: "" }] })} className={`${plain} mt-3`}>Add a line</button>}
        </Part>}
        {d.kind === "board" && <Decisions list={b.decisions} set={(decisions) => setBody({ decisions })} editor={editor} here={enough(b.directors).here} locked={locked} />}
        {d.kind !== "letter" && (!locked || v.html) && <Part title="Anything else (optional)">{editor(v.html, (html) => set({ html }), "Anything else", true)}</Part>}
        {d.kind !== "board" && <Part title={d.kind === "letter" ? "Ending and signatures" : "Next meeting and signatures"} about="A person from the office can sign with a button after you finish. Everyone else signs on paper. Take the tick away to write only the name, without a line.">
          <div className="grid gap-4">
            {d.kind === "letter" ? <Label text={b.look ? "Closing words (optional)" : "Closing words"}><input value={b.close} maxLength={120} onChange={(e) => setBody({ close: e.target.value })} className={input} /></Label> : <Label text="Next meeting (optional)"><input value={b.next} maxLength={200} onChange={(e) => setBody({ next: e.target.value })} placeholder="11 January 2027, 10:30" className={input} /></Label>}
            {b.signers.map((s, i) => <div key={i} className="grid items-center gap-2 sm:grid-cols-[1fr_1fr_auto_auto]"><Who label={`Signature ${i + 1}`} user={s.user} name={s.name} people={o.people} locked={locked} onChange={(user, name) => setBody({ signers: change<Signer>(latest.current.body.signers, i, { user, name }) })} /><input aria-label={`Role ${i + 1}`} value={s.role} maxLength={120} placeholder="Role" onChange={(e) => setBody({ signers: change<Signer>(b.signers, i, { role: e.target.value }) })} className={small} /><Tick text="Line to sign" checked={!s.plain} onChange={(on) => setBody({ signers: change<Signer>(b.signers, i, { plain: !on }) })} />{!locked && <button type="button" onClick={() => setBody({ signers: without(b.signers, i) })} className={drop}>Remove</button>}</div>)}
            {!locked && b.signers.length < 12 && <button type="button" onClick={() => setBody({ signers: [...b.signers, { user: null, name: "", role: "" }] })} className={`${plain} justify-self-start`}>Add a name</button>}
          </div>
        </Part>}
      </fieldset>

      <div className="mt-6 flex flex-wrap gap-2.5">
        {d.state === "draft" && d.mayWrite && <button type="button" disabled={busy} onClick={() => confirm(d.version > 1 ? "Delete this new version? The finished one stays." : "Delete this draft?") && run(() => deletePaper(d.id), () => router.push(kind.href))} className={danger}>Delete draft</button>}
        {d.mayCancel && <button type="button" onClick={() => { setError(""); setReason(""); setWindow("cancel"); }} className={danger}>Cancel this paper</button>}
      </div>

      {window === "finish" && <Dialog title="Finish" onClose={() => setWindow(null)}>
        <div className="space-y-5">
          <p>{d.version > 1 ? "It keeps its number and gets a new QR code. The old code will say that there is a newer version." : "It gets its reference number and a QR code."} After this it cannot be changed. To correct something, you make a new version.</p>
          {openParts(v).length > 0 && <Message bad text={`Still to write: ${openParts(v).slice(0, 12).join(", ")}${openParts(v).length > 12 ? " and more" : ""}. It would be on the paper like this.`} />}
          {d.kind === "board" && !enough(b.directors).ok && <Message bad text={`Only ${enough(b.directors).share}% of the directors were present. Usually at least 51% are needed. Ask your lawyer before you use these decisions.`} />}
          {b.todo.some((t) => t.task && !t.made) && <p className="text-[14px] text-soft">{b.todo.filter((t) => t.task && !t.made).length === 1 ? "One to-do becomes a task." : `${b.todo.filter((t) => t.task && !t.made).length} to-dos become tasks.`}</p>}
          {mine && (o.signature ? <Tick text="Add my signature" checked={sign} onChange={setSign} /> : <p className="text-[14px] text-soft">To sign it, first add your signature under <Link href="/office/account" className={link}>My account</Link>.</p>)}
          {error && <Message bad text={error} />}
          <div className="flex gap-2.5"><button type="button" disabled={busy} onClick={() => run(() => finishPaper(d.id, sign))} className={gold}>{busy ? "Finishing…" : "Finish"}</button><button type="button" onClick={() => setWindow(null)} className={plain}>Back</button></div>
        </div>
      </Dialog>}
      {window === "chat" && <DocChat id={d.id} onClose={() => { setWindow(null); router.refresh(); }} />}
      {window === "cancel" && <Dialog title="Cancel this paper" onClose={() => setWindow(null)}>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(() => cancelPaper(d.id, reason)); }}>
          <p className="text-[14px] text-soft">The number stays in the register. The QR code will say that it is cancelled, and links and the portal stop showing it.</p>
          <Label text="Why is it cancelled?"><input required autoFocus value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} className={input} /></Label>
          {error && <Message bad text={error} />}
          <div className="flex gap-2.5"><button disabled={busy || !reason.trim()} className={danger}>Cancel it</button><button type="button" onClick={() => setWindow(null)} className={plain}>Keep it</button></div>
        </form>
      </Dialog>}
    </div>
  );
}

const signersIn = (d: Doc): Signer[] => (d.kind === "board" ? d.body.directors.filter((x) => x.present && x.name).map((x) => ({ user: x.user, name: x.name, role: x.role })) : d.body.signers.filter((s) => !s.plain));

const Client = ({ doc, tools, onChange }: { doc: DocInput; tools: DocTools; onChange: (client: number | null) => void }) => <Label text="Client (optional)" help={tools.clients.length ? "Needed to show it in the client's portal." : undefined}><select value={doc.client ?? ""} onChange={(e) => onChange(Number(e.target.value) || null)} className={input}><option value="">None</option>{tools.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Label>;

type Edit = (value: string, onChange: (html: string) => void, label: string, small?: boolean) => React.ReactNode;
/** Editors keep their own text, so each line needs a name that stays with it when others are removed or moved */
function useKeys(length: number) {
  const next = useRef(length);
  const [keys, setKeys] = useState(() => Array.from({ length }, (_, i) => i));
  return { keys, add: () => setKeys((k) => [...k, next.current++]), remove: (i: number) => setKeys((k) => without(k, i)), swap: (i: number) => setKeys((k) => swapped(k, i)) };
}
const swapped = <T,>(list: T[], i: number) => { const c = [...list]; [c[i - 1], c[i]] = [c[i], c[i - 1]]; return c; };

/** The lines under the big title */
function Facts({ list, set, day, locked }: { list: Fact[]; set: (list: Fact[]) => void; day: string; locked: boolean }) {
  return (
    <Part title="Lines under the title" about="Two stand next to each other on the paper.">
      <div className="grid gap-2.5">{list.map((f, i) => (
        <div key={i} className="grid items-start gap-2 max-sm:border-b max-sm:border-ink/10 max-sm:pb-2.5 sm:grid-cols-[1fr_1.8fr_auto]">
          <input aria-label={`Name of line ${i + 1}`} value={f.label} maxLength={60} placeholder="Name" onChange={(e) => set(change(list, i, { label: e.target.value }))} className={small} />
          {f.day ? <p className="px-1 py-2 text-[14.5px] text-soft">{day}, the date above</p> : <textarea aria-label={`Line ${i + 1}`} rows={f.value.split("\n").length} value={f.value} maxLength={400} placeholder="Text" onChange={(e) => set(change(list, i, { value: e.target.value }))} className={small} />}
          {!locked && <div className="flex">{i > 0 && <button type="button" aria-label={`Move line ${i + 1} up`} onClick={() => set(swapped(list, i))} className={drop}>Up</button>}<button type="button" aria-label={`Remove line ${i + 1}`} onClick={() => set(without(list, i))} className={drop}>Remove</button></div>}
        </div>))}</div>
      {!locked && list.length < 24 && <div className={`flex flex-wrap gap-2.5 ${list.length ? "mt-3" : ""}`}><button type="button" onClick={() => set([...list, { label: "", value: "", day: false }])} className={plain}>Add a line</button>{!list.some((f) => f.day) && <button type="button" onClick={() => set([...list, { label: "Date", value: "", day: true }])} className={plain}>Add the date</button>}</div>}
    </Part>
  );
}

function Topics({ list, set, editor, locked }: { list: Topic[]; set: (list: Topic[]) => void; editor: Edit; locked: boolean }) {
  const { keys, add, remove, swap } = useKeys(list.length);
  const now = useRef(list); now.current = list;
  return (
    <Part title="Topics">
      <div className="grid gap-6">{list.map((t, i) => (
        <div key={keys[i]} className="border-t border-ink/10 pt-5 first:border-0 first:pt-0">
          <div className="mb-3 flex items-center gap-2"><span className="w-5 font-medium text-label">{i + 1}</span><input aria-label={`Topic ${i + 1}`} value={t.title} maxLength={300} placeholder="Topic" onChange={(e) => set(change(list, i, { title: e.target.value }))} className={`${small} font-medium`} />{!locked && i > 0 && <button type="button" onClick={() => { swap(i); set(swapped(list, i)); }} className={drop}>Up</button>}{!locked && <button type="button" onClick={() => { remove(i); set(without(list, i)); }} className={drop}>Remove</button>}</div>
          <div className="grid gap-4 md:grid-cols-2"><div className="min-w-0 text-[14px] font-medium"><span className="mb-1.5 block">What we talked about</span><div className="font-normal">{editor(t.talk, (talk) => set(change(now.current, i, { talk })), `What we talked about, topic ${i + 1}`, true)}</div></div><div className="min-w-0 text-[14px] font-medium"><span className="mb-1.5 block">What we decided</span><div className="font-normal">{editor(t.decided, (decided) => set(change(now.current, i, { decided })), `What we decided, topic ${i + 1}`, true)}</div></div></div>
        </div>))}</div>
      {!locked && <button type="button" onClick={() => { add(); set([...list, { title: "", talk: "", decided: "" }]); }} className={`${plain} ${list.length ? "mt-5" : ""}`}>Add a topic</button>}
    </Part>
  );
}

function Todos({ list, set, people, locked, project }: { list: Todo[]; set: (list: Todo[]) => void; people: DocTools["people"]; locked: boolean; project: boolean }) {
  return (
    <Part title="To do" about={`Tick “Make a task” and it appears in that person's tasks when you finish${project ? ", in the project of this meeting" : ""}.`}>
      <div className="grid gap-4">{list.map((t, i) => (
        <div key={i} className="grid items-start gap-2 border-t border-ink/10 pt-4 first:border-0 first:pt-0 md:grid-cols-[1.6fr_1fr_1fr_auto]">
          <div><input aria-label={`To do ${i + 1}`} value={t.what} maxLength={200} placeholder="What has to be done?" onChange={(e) => set(change(list, i, { what: e.target.value }))} className={small} />{t.user !== null && <div className="mt-2">{t.made ? <Link href={`/office/tasks?task=${t.made}`} className={`text-[13px] ${link}`}>Open the task</Link> : <Tick text="Make a task" checked={t.task} onChange={(task) => set(change(list, i, { task }))} />}</div>}</div>
          <Who label={`Who does ${i + 1}`} user={t.user} name={t.who} people={people} locked={locked} onChange={(user, who) => set(change(list, i, { user, who, task: user !== null }))} />
          <input type="date" aria-label={`By when ${i + 1}`} value={t.due} onChange={(e) => set(change(list, i, { due: e.target.value }))} className={small} />
          {!locked && <button type="button" onClick={() => set(without(list, i))} className={drop}>Remove</button>}
        </div>))}</div>
      {!locked && <button type="button" onClick={() => set([...list, { what: "", user: null, who: "", due: "", task: false }])} className={`${plain} ${list.length ? "mt-4" : ""}`}>Add a line</button>}
    </Part>
  );
}

function Directors({ list, set, people, locked }: { list: Director[]; set: (list: Director[]) => void; people: DocTools["people"]; locked: boolean }) {
  const q = enough(list);
  return (
    <Part title="Directors">
      <div className="grid gap-2.5">{list.map((x, i) => <div key={i} className="grid grid-cols-[1fr_auto] items-center gap-2 max-sm:border-b max-sm:border-ink/10 max-sm:pb-2.5 sm:grid-cols-[1fr_1fr_auto_auto] [&>*:nth-child(-n+2)]:max-sm:col-span-2"><Who label={`Director ${i + 1}`} user={x.user} name={x.name} people={people} locked={locked} onChange={(user, name) => set(change(list, i, { user, name }))} /><input aria-label={`Role of director ${i + 1}`} value={x.role} maxLength={80} placeholder="Director" onChange={(e) => set(change(list, i, { role: e.target.value }))} className={small} /><Tick text="Present" checked={x.present} onChange={(present) => set(change(list, i, { present }))} />{!locked && <button type="button" onClick={() => set(without(list, i))} className={drop}>Remove</button>}</div>)}</div>
      {!locked && <button type="button" onClick={() => set([...list, { user: null, name: "", role: "Director", present: true }])} className={`${plain} mt-3`}>Add a director</button>}
      {q.all > 0 && <p className={`mt-4 text-[14.5px] font-medium ${q.ok ? "text-label" : "text-red-500"}`} aria-live="polite">{q.here} of {q.all} present, {q.share}%. {q.ok ? "Enough to decide." : "Not enough to decide. At least 51% are needed."}</p>}
    </Part>
  );
}

function Decisions({ list, set, editor, here, locked }: { list: Decision[]; set: (list: Decision[]) => void; editor: Edit; here: number; locked: boolean }) {
  const { keys, add, remove, swap } = useKeys(list.length);
  const now = useRef(list); now.current = list;
  const says = { "": "", yes: "Accepted", no: "Not accepted", tie: "Equal votes" };
  return (
    <Part title="Decisions" about="Their names are also the list of what you decide about, on the first page.">
      <div className="grid gap-7">{list.map((x, i) => {
        const r = result(x), many = [x.yes, x.no, x.none].reduce((t, v) => t + (Number(v) || 0), 0) > here;
        const vote = (key: "yes" | "no" | "none", name: string) => <label className="text-[13px] text-soft">{name}<input inputMode="numeric" aria-label={`${name}, decision ${i + 1}`} value={x[key]} maxLength={3} onChange={(e) => set(change(list, i, { [key]: e.target.value.replace(/\D/g, "") }))} className={`${small} mt-1 text-center`} /></label>;
        return (
          <div key={keys[i]} className="border-t border-ink/10 pt-6 first:border-0 first:pt-0">
            <div className="mb-3 flex items-center gap-2"><span className="w-5 font-medium text-label">{i + 1}</span><input aria-label={`Decision ${i + 1}`} value={x.title} maxLength={300} placeholder="What is it about?" onChange={(e) => set(change(list, i, { title: e.target.value }))} className={`${small} font-medium`} />{!locked && i > 0 && <button type="button" onClick={() => { swap(i); set(swapped(list, i)); }} className={drop}>Up</button>}{!locked && <button type="button" onClick={() => { remove(i); set(without(list, i)); }} className={drop}>Remove</button>}</div>
            {editor(x.text, (text) => set(change(now.current, i, { text })), `Text of decision ${i + 1}`, true)}
            <div className="mt-3 grid grid-cols-3 items-start gap-3 sm:grid-cols-[84px_84px_84px_1fr]">{vote("yes", "For")}{vote("no", "Against")}{vote("none", "No vote")}<label className="col-span-3 text-[13px] text-soft sm:col-span-1">Other opinion or personal interest<textarea rows={1} aria-label={`Other opinion, decision ${i + 1}`} value={x.other} maxLength={1000} onChange={(e) => set(change(list, i, { other: e.target.value }))} className={`${small} mt-1`} /></label></div>
            {many ? <p className="mt-2 text-[14px] text-red-500">More votes than directors who are present.</p> : r === "tie" || (x.tie && x.yes === x.no) ? <label className="mt-3 flex flex-wrap items-center gap-3 text-[14px]">Equal votes. The chairperson decides:<select aria-label={`Chairperson decides ${i + 1}`} value={x.tie} onChange={(e) => set(change(list, i, { tie: e.target.value as "" }))} className={`${small} !w-auto`}><option value="">Choose</option><option value="yes">Accepted</option><option value="no">Not accepted</option></select></label> : r && <p className={`mt-2 text-[14.5px] font-medium ${r === "yes" ? "text-label" : "text-red-500"}`}>{says[r]}</p>}
          </div>);
      })}</div>
      {!locked && <button type="button" onClick={() => { add(); set([...list, { title: "", text: "", yes: "", no: "", none: "", other: "", tie: "" }]); }} className={`${plain} ${list.length ? "mt-6" : ""}`}>Add a decision</button>}
    </Part>
  );
}
