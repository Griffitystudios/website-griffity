"use client";

import { input } from "@/components/admin/ui";
import { cash } from "./time";
import { Label } from "./form";

export type LineRow = { description: string; detail: string; qty: string; rate: string };
export const emptyLine: LineRow = { description: "", detail: "", qty: "1", rate: "" };
const amount = (text: string) => Number(text.replace(/,/g, "")) || 0;

export type Off = { discount: string; discountAs: "amount" | "percent" };
/** What is sold: a line with a small text under it, how many, and the price. For invoices and quotations. */
export default function Lines({ rows, setRows, off, setOff, currency, past = 0, children }: { /** Added to the total of the form, but not a line */ past?: number; children?: React.ReactNode; rows: LineRow[]; setRows: (rows: LineRow[]) => void; off: Off; setOff: (value: Off) => void; currency: string }) {
  const set = (i: number, key: keyof LineRow, value: string) => setRows(rows.map((r, n) => (n === i ? { ...r, [key]: value } : r)));
  const sum = rows.reduce((t, r) => t + Math.round(amount(r.qty) * amount(r.rate) * 100), 0);
  const percent = off.discountAs === "percent";
  const less = percent ? Math.round((sum * amount(off.discount.replace("%", ""))) / 100) : Math.round(amount(off.discount) * 100);
  const sign = currency === "NPR" ? "Rs" : currency;
  return (
    <div className="space-y-4 md:col-span-2">
      <p className="text-[14px] font-medium">Lines</p>
      {rows.map((r, i) => (
        <div key={i} className="grid gap-x-3 gap-y-2 md:grid-cols-[minmax(0,1fr)_100px_140px_auto]">
          <input aria-label={`Line ${i + 1} description`} placeholder="What it is for" value={r.description} onChange={(e) => set(i, "description", e.target.value)} className={input} />
          <input aria-label={`Line ${i + 1} quantity`} inputMode="decimal" placeholder="Qty" value={r.qty} onChange={(e) => set(i, "qty", e.target.value)} className={input} />
          <input aria-label={`Line ${i + 1} rate`} inputMode="decimal" placeholder={`Rate (${sign})`} value={r.rate} onChange={(e) => set(i, "rate", e.target.value)} className={input} />
          <button type="button" disabled={rows.length === 1} onClick={() => setRows(rows.filter((_, n) => n !== i))} className="text-left text-[14px] text-soft underline underline-offset-4 hover:text-red-500 disabled:opacity-40">Remove</button>
          <input aria-label={`Line ${i + 1} details`} maxLength={200} placeholder="Details in small text, like: 8 pages, one year of support (optional)" value={r.detail} onChange={(e) => set(i, "detail", e.target.value)} className={`${input} py-2 text-[14px] md:col-span-3`} />
        </div>
      ))}
      {rows.length < 20 && <button type="button" onClick={() => setRows([...rows, emptyLine])} className="text-[14px] text-label underline underline-offset-4">Add a line</button>}
      {children}
      <div className="flex flex-wrap items-end justify-between gap-4 border-t border-ink/10 pt-4">
        <div className="flex items-end gap-2.5"><div className="w-[150px]"><Label text="Discount (optional)"><input inputMode="decimal" value={off.discount} onChange={(e) => setOff({ ...off, discount: e.target.value })} className={input} /></Label></div><select aria-label="Discount in" value={off.discountAs} onChange={(e) => setOff({ discount: "", discountAs: e.target.value as Off["discountAs"] })} className={`${input} !w-[96px]`}><option value="amount">{sign}</option><option value="percent">%</option></select></div>
        <p className="text-right text-[14px] text-soft">{less > 0 && <span className="block">Discount − {cash(less, currency)}</span>}Together, before VAT<span className="block text-[20px] font-medium text-ink tabular-nums">{cash(Math.max(0, sum - less), currency)}</span>{past > 0 && <span className="mt-1 block">With past due {cash(past, currency)}: <b className="font-semibold text-ink">{cash(Math.max(0, sum - less) + past, currency)}</b></span>}</p>
      </div>
    </div>
  );
}
