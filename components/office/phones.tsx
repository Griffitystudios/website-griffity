"use client";

import { useState } from "react";
import { answerPhone, dropPhone } from "@/app/office/actions";
import { ago, box, gold, input, Message } from "@/components/admin/ui";
import type { PhoneView } from "@/lib/office/door";
import { useSend } from "./form";

/** Phones for attendance: HR types the four numbers from the person's phone */
export default function Phones({ list }: { list: PhoneView[] }) {
  const [typed, setTyped] = useState<Record<number, string>>({});
  const { busy, error, send } = useSend();
  if (!list.length) return null;
  return (
    <section className="mx-auto mb-10 max-w-[1000px]">
      <h2 className="mb-1 mt-10 text-[18px] font-semibold">Phones for attendance</h2>
      <p className="mb-3 text-[14px] text-soft">Approve a phone only when the person stands in front of you with it. Type the four numbers it shows.</p>
      {error && <div className="mb-3"><Message bad text={error} /></div>}
      <ul className={`${box} divide-y divide-ink/10`}>{list.map((p) => (
        <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2.5 px-5 py-3.5">
          <span><span className="block font-medium">{p.person}</span><span className="block text-[13px] text-soft" suppressHydrationWarning>{p.name}{p.state === "waiting" ? ` · asked ${ago(p.at)}` : p.usedAt ? ` · used ${ago(p.usedAt)}` : " · not used yet"}</span></span>
          <span className="flex flex-wrap items-center gap-3">
            {p.state === "waiting" && <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send(() => answerPhone(p.id, typed[p.id] ?? "")); }}><input required inputMode="numeric" pattern="[0-9]{4}" maxLength={4} aria-label={`Four numbers on the phone of ${p.person}`} placeholder="0000" value={typed[p.id] ?? ""} onChange={(e) => setTyped({ ...typed, [p.id]: e.target.value })} className={`${input} !w-[92px] py-2 text-center tracking-[0.15em]`} /><button disabled={busy} className={gold}>Approve</button></form>}
            <button type="button" disabled={busy} onClick={() => confirm(`Remove this phone of ${p.person}? They cannot check in with it any more.`) && send(() => dropPhone(p.id))} className="text-[14px] text-soft hover:text-red-500">Remove</button>
          </span>
        </li>
      ))}</ul>
    </section>
  );
}
