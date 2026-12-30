"use client";

import type { Due } from "@/lib/office/money";
import { day } from "./references";
import { cash } from "./time";

/** Older invoices with something still to pay. Tick the ones to ask for again, or that the money is also for. */
export default function Dues({ title, about, open, chosen, setChosen }: { title: string; about?: string; open: Pick<Due, "id" | "number" | "date" | "due" | "balance" | "currency">[]; chosen: number[]; setChosen: (ids: number[]) => void }) {
  if (!open.length) return null;
  return (
    <fieldset className="rounded-[10px] border border-ink/15 px-4 py-3.5">
      <legend className="px-1.5 text-[14px] font-medium">{title}</legend>
      {about && <p className="mb-2 text-[13px] text-soft">{about}</p>}
      {open.map((o) => (
        <label key={o.id} className="flex cursor-pointer items-center gap-3 py-1.5 text-[14px]">
          <input type="checkbox" checked={chosen.includes(o.id)} onChange={(e) => setChosen(e.target.checked ? [...chosen, o.id] : chosen.filter((c) => c !== o.id))} className="h-4 w-4 shrink-0 accent-gold" />
          <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{o.number}<span className="block text-[13px] text-soft">{o.due ? `due ${day(o.due)}` : day(o.date)}</span></span>
          <span className="tabular-nums">{cash(o.balance, o.currency)} left</span>
        </label>
      ))}
    </fieldset>
  );
}
