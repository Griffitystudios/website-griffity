"use client";

import { useState } from "react";
import { input } from "@/components/admin/ui";
import { dateLine, enDate, fromBs, npDate, npDigits, npLength, npMonths, npMonthsEn, npYears, toBs, type DateStyle } from "@/lib/nepali";


/** A date from the English or the Nepali calendar. The other one is shown below it. */
export default function DatePick({ value, onChange, label, optional, disabled }: { value: string; onChange: (iso: string) => void; label: string; optional?: boolean; disabled?: boolean }) {
  const [nepali, setNepali] = useState(false);
  const b = value ? toBs(value) : null;
  const flip = (on: boolean) => { setNepali(on); };
  const set = (part: Partial<{ y: number; m: number; d: number }>) => {
    const next = { ...(b ?? toBs(new Date(Date.now() + 5.75 * 3600_000).toISOString().slice(0, 10))!), ...part };
    next.d = Math.min(next.d, npLength(next.y, next.m));
    const iso = fromBs(next); if (iso) onChange(iso);
  };
  return (
    <div className="block text-[14px] font-medium" role="group" aria-label={label}>
      <span className="mb-1.5 flex items-baseline justify-between gap-3"><span>{label}{optional && " (optional)"}</span>{!disabled && <span className="flex gap-2.5 text-[12.5px] font-normal"><button type="button" aria-pressed={!nepali} onClick={() => flip(false)} className={nepali ? "text-soft hover:text-label" : "text-label"}>English</button><button type="button" aria-pressed={nepali} onClick={() => flip(true)} className={nepali ? "text-label" : "text-soft hover:text-label"}>नेपाली</button></span>}</span>
      {nepali ? (
        <span className="grid grid-cols-[1fr_1.3fr_0.8fr] gap-1.5">
          <select aria-label={`${label}, Nepali year`} disabled={disabled} value={b?.y ?? ""} onChange={(e) => set({ y: Number(e.target.value) })} className={`${input} !px-2`}>{!b && <option value="">वर्ष</option>}{npYears.map((y) => <option key={y} value={y}>{npDigits(y)}</option>)}</select>
          <select aria-label={`${label}, Nepali month`} disabled={disabled} value={b?.m ?? ""} onChange={(e) => set({ m: Number(e.target.value) })} className={`${input} !px-2`}>{!b && <option value="">महिना</option>}{npMonths.map((m, i) => <option key={m} value={i + 1} title={npMonthsEn[i]}>{m}</option>)}</select>
          <select aria-label={`${label}, Nepali day`} disabled={disabled} value={b?.d ?? ""} onChange={(e) => set({ d: Number(e.target.value) })} className={`${input} !px-2`}>{!b && <option value="">गते</option>}{Array.from({ length: b ? npLength(b.y, b.m) : 32 }, (_, i) => <option key={i} value={i + 1}>{npDigits(i + 1)}</option>)}</select>
        </span>
      ) : <input type="date" aria-label={label} required={!optional} disabled={disabled} value={value} onChange={(e) => onChange(e.target.value)} className={input} />}
      {value && <span className="mt-1.5 block text-[13px] font-normal text-soft">{nepali ? enDate(value, true) : npDate(value, true)}</span>}
    </div>
  );
}

/** Which calendar is printed on the paper, and with the day of the week or not */
export function DateLook({ value, onChange, day, disabled }: { value: DateStyle; onChange: (style: DateStyle) => void; day: string; disabled?: boolean }) {
  const [which, on] = value.split("+");
  return (
    <div className="text-[14px] font-medium">
      <span className="mb-1.5 block">Date on the paper</span>
      <span className="flex items-center gap-3"><select aria-label="Date on the paper" disabled={disabled} value={which} onChange={(e) => onChange((on ? `${e.target.value}+day` : e.target.value) as DateStyle)} className={input}><option value="en">English</option><option value="np">Nepali</option><option value="both">Both</option></select>
        <label className="flex shrink-0 items-center gap-2 font-normal"><input type="checkbox" disabled={disabled} checked={Boolean(on)} onChange={(e) => onChange((e.target.checked ? `${which}+day` : which) as DateStyle)} className="h-4 w-4 accent-gold" />Day</label></span>
      {day && <span className="mt-1.5 block text-[13px] font-normal text-soft">{dateLine(day, value)}</span>}
    </div>
  );
}
const LOOK = "griffity-date-";
/** The last choice in this browser for one kind of paper */
export const lastLook = (kind: string): DateStyle => { try { return (localStorage.getItem(LOOK + kind) as DateStyle) || "en"; } catch { return "en"; } };
export const keepLook = (kind: string, style: DateStyle) => { try { localStorage.setItem(LOOK + kind, style); } catch { /* only a convenience */ } };
