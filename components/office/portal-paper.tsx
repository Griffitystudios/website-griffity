"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { portalMinutes } from "@/app/portal/actions";
import { call, gold, input, Message, plain } from "@/components/admin/ui";
import type { PortalDoc } from "@/lib/office/docs";

/** Minutes or a letter in the client portal. Minutes can be confirmed there. */
export default function PortalPaper({ paper: p, day }: { paper: PortalDoc; day: string }) {
  const router = useRouter();
  const [writing, setWriting] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const answer = async (yes: boolean) => {
    setBusy(true); setError("");
    const r = await call(() => portalMinutes(p.id, yes, text));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setWriting(false); setText("");
    if (yes) return router.push("/portal?thanks=1");
    router.refresh();
  };
  return (
    <li className="px-5 py-4">
      <div className="grid gap-x-6 gap-y-1 md:grid-cols-[minmax(0,1fr)_140px_auto] md:items-center">
        <a href={`/portal/pdf/document?id=${p.id}`} className="font-medium hover:text-label [overflow-wrap:anywhere]">{p.title}<span className="block text-[13px] font-normal text-soft">{p.kind === "minutes" ? "Minutes" : "Letter"} {p.number}{p.version > 1 && `, version ${p.version}`}</span></a>
        <span className="text-[14px] text-soft">{day}</span>
        <a href={`/portal/pdf/document?id=${p.id}`} className={`${plain} justify-self-start`}>PDF</a>
      </div>
      {p.kind === "minutes" && (p.answer && !writing ? (
        <p className="mt-3 text-[14px]">{p.answer === "yes" ? <span className="text-label">You confirmed these minutes.</span> : <>You wrote: {p.note}</>} <button type="button" onClick={() => { setWriting(true); setText(p.note); }} className="text-soft underline underline-offset-4 hover:text-label">Change</button></p>
      ) : (
        <div className="mt-3">
          {!writing && <p className="mb-2.5 text-[14px] text-soft">Is everything written down correctly?</p>}
          {writing && <textarea autoFocus rows={3} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} aria-label="What is not right?" placeholder="What is missing or not right?" className={`${input} mb-2.5`} />}
          <div className="flex flex-wrap gap-2.5"><button type="button" disabled={busy} onClick={() => answer(true)} className={writing ? plain : gold}>Looks right</button>{writing ? <button type="button" disabled={busy || text.trim().length < 3} onClick={() => answer(false)} className={gold}>Send</button> : <button type="button" onClick={() => setWriting(true)} className={plain}>Something is not right</button>}</div>
        </div>
      ))}
      {error && <div className="mt-2.5"><Message bad text={error} /></div>}
    </li>
  );
}
