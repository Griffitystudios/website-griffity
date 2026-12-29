"use client";

import { input } from "@/components/admin/ui";
import { money } from "./time";
import { Label } from "./form";

export type LineRow = { description: string; detail: string; qty: string; rate: string };
export const emptyLine: LineRow = { description: "", detail: "", qty: "1", rate: "" };
const amount = (text: string) => Number(text.replace(/,/g, "")) || 0;

/** What is sold: a line with a small text under it, how many, and the price. For invoices and quotations. */
export default function Lines({ rows, setRows, discount, setDiscount }: { rows: LineRow[]; setRows: (rows: LineRow[]) => void; discount: string; setDiscount: (value: string) => void }) {
  const set = (i: number, key: keyof LineRow, value: string) => setRows(rows.map((r, n) => (n === i ? { ...r, [key]: value } : r)));
  const sum = rows.reduce((t, r) => t + Math.round(amount(r.qty) * amount(r.rate) * 100), 0);
  return (
    <div className="space-y-4 md:col-span-2">
      <p className="text-[14px] font-medium">Lines</p>
      {rows.map((r, i) => (
        <div key={i} className="grid gap-x-3 gap-y-2 md:grid-cols-[minmax(0,1fr)_100px_140px_auto]">
          <input aria-label={`Line ${i + 1} description`} placeholder="What it is for" value={r.description} onChange={(e) => set(i, "description", e.target.value)} className={input} />
          <input aria-label={`Line ${i + 1} quantity`} inputMode="decimal" placeholder="Qty" value={r.qty} onChange={(e) => set(i, "qty", e.target.value)} className={input} />
          <input aria-label={`Line ${i + 1} rate`} inputMode="decimal" placeholder="Rate (Rs)" value={r.rate} onChange={(e) => set(i, "rate", e.target.value)} className={input} />
          <button type="button" disabled={rows.length === 1} onClick={() => setRows(rows.filter((_, n) => n !== i))} className="text-left text-[14px] text-soft underline underline-offset-4 hover:text-red-500 disabled:opacity-40">Remove</button>
          <input aria-label={`Line ${i + 1} details`} maxLength={200} placeholder="Details in small text, like: 8 pages, one year of support (optional)" value={r.detail} onChange={(e) => set(i, "detail", e.target.value)} className={`${input} py-2 text-[14px] md:col-span-3`} />
        </div>
      ))}
      {rows.length < 20 && <button type="button" onClick={() => setRows([...rows, emptyLine])} className="text-[14px] text-label underline underline-offset-4">Add a line</button>}
      <div className="flex flex-wrap items-end justify-between gap-4 border-t border-ink/10 pt-4">
        <div className="w-[180px]"><Label text="Discount in Rs (optional)"><input inputMode="decimal" value={discount} onChange={(e) => setDiscount(e.target.value)} className={input} /></Label></div>
        <p className="text-right text-[14px] text-soft">Together, before VAT<span className="block text-[20px] font-medium text-ink tabular-nums">Rs {money(Math.max(0, sum - Math.round(amount(discount) * 100)))}</span></p>
      </div>
    </div>
  );
}
