"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { portalAnswer, portalComment } from "@/app/portal/actions";
import { box, call, gold, input, Message, plain } from "@/components/admin/ui";

export function Answer({ id }: { id: number }) {
  const router = useRouter();
  const [changing, setChanging] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const answer = async (yes: boolean) => {
    setBusy(true); setError("");
    const r = await call(() => portalAnswer(id, yes, text));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    if (yes) return router.push("/portal?thanks=1");
    router.refresh();
  };
  return (
    <div className="mt-4 rounded-[12px] border border-gold p-4">
      <p className="font-medium">We need your answer on this step.</p>
      {changing && <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="What should change?" aria-label="What should change?" className={`${input} mt-3`} />}
      {error && <div className="mt-2"><Message bad text={error} /></div>}
      <div className="mt-3 flex flex-wrap gap-2.5">
        {changing ? <><button type="button" disabled={busy} onClick={() => answer(false)} className={gold}>Send</button><button type="button" disabled={busy} onClick={() => setChanging(false)} className={plain}>Back</button></> : <><button type="button" disabled={busy} onClick={() => confirm("Approve this step?") && answer(true)} className={gold}>Approve</button><button type="button" disabled={busy} onClick={() => setChanging(true)} className={plain}>Ask for changes</button></>}
      </div>
    </div>
  );
}

export function Write({ project }: { project: number }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true); setError("");
    const r = await call(() => portalComment(project, text));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setText("");
    router.refresh();
  };
  return <form onSubmit={send} className={`${box} space-y-3 p-5`}><textarea required rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write to the Griffity team" aria-label="Message" className={input} />{error && <Message bad text={error} />}<button disabled={busy} className={gold}>{busy ? "Sending…" : "Send"}</button></form>;
}
