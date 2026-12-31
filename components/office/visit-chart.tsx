"use client";

import { useState } from "react";

type Point = { day: string; visitors: number; views: number };
const at = (d: string) => new Date(`${d}T00:00:00Z`);
const short = (d: string) => at(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const long = (d: string) => at(d).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
/** A round number above the highest bar */
const top = (n: number) => { if (n <= 4) return 4; const p = 10 ** Math.floor(Math.log10(n)); return [1, 2, 4, 6, 8, 10].map((k) => k * p).find((x) => x >= n && x % 2 === 0) ?? 10 * p; };

export default function VisitChart({ points, weekly }: { points: Point[]; weekly: boolean }) {
  const [on, setOn] = useState<number | null>(null);
  const bars = weekly ? Array.from({ length: Math.ceil(points.length / 7) }, (_, i) => points.slice(Math.max(0, points.length - 7 * (Math.ceil(points.length / 7) - i)), points.length - 7 * (Math.ceil(points.length / 7) - i - 1))).filter((w) => w.length === 7).map((w) => ({ day: w[0].day, visitors: w.reduce((n, p) => n + p.visitors, 0), views: w.reduce((n, p) => n + p.views, 0) })) : points;
  const max = top(Math.max(...bars.map((b) => b.visitors)));
  const shown = on === null ? null : bars[on];
  const name = (b: Point) => (weekly ? `Week from ${long(b.day)}` : long(b.day));
  const marks = [0, Math.floor((bars.length - 1) / 2), bars.length - 1].filter((x, i, a) => a.indexOf(x) === i);
  return (
    <div className="mt-4">
      <div className="flex gap-3">
        <div className="relative h-[180px] min-w-0 flex-1" onMouseLeave={() => setOn(null)}>
          {[0, 0.5, 1].map((y) => <span key={y} aria-hidden className={`absolute inset-x-0 h-px ${y ? "bg-ink/[.08]" : "bg-ink/25"}`} style={{ bottom: `${y * 100}%` }} />)}
          <div className="absolute inset-0 flex items-end">
            {bars.map((b, i) => (
              <div key={b.day} onMouseEnter={() => setOn(i)} onClick={() => setOn(i)} className={`flex h-full min-w-0 flex-1 items-end justify-center ${bars.length > 45 ? "px-px" : "px-[2px]"}`}>
                <span className={`block w-full max-w-[24px] rounded-t-[4px] bg-gold transition-opacity ${on !== null && on !== i ? "opacity-45" : ""}`} style={{ height: b.visitors ? `max(3px, ${(b.visitors / max) * 100}%)` : 0 }} />
              </div>
            ))}
          </div>
          {shown && <div role="status" className="pointer-events-none absolute top-0 z-10 whitespace-nowrap rounded-[10px] border border-ink/15 bg-page px-3 py-2 text-[13px] leading-[1.5]" style={(on! + 0.5) / bars.length > 0.5 ? { right: `${(1 - on! / bars.length) * 100}%`, marginRight: 6 } : { left: `${((on! + 1) / bars.length) * 100}%`, marginLeft: 6 }}><b className="block font-semibold">{shown.visitors} {shown.visitors === 1 ? "visitor" : "visitors"}</b><span className="block text-soft">{shown.views} pages opened</span><span className="block text-soft">{name(shown)}</span></div>}
        </div>
        <div aria-hidden className="relative h-[180px] w-8 shrink-0 text-[12px] tabular-nums text-soft">{[0, 0.5, 1].map((y) => <span key={y} className="absolute translate-y-1/2 leading-none" style={{ bottom: `${y * 100}%` }}>{(max * y).toLocaleString("en-IN")}</span>)}</div>
      </div>
      <div aria-hidden className="mr-11 mt-2.5 flex justify-between text-[12px] text-soft">{marks.map((i) => <span key={i}>{short(bars[i].day)}</span>)}</div>
      <details className="mt-3 text-[13px]"><summary className="cursor-pointer text-soft hover:text-label">Show as a table</summary>
        <div className="mt-2 max-h-[260px] overflow-auto"><table className="w-full max-w-[460px] text-left"><thead className="text-soft"><tr><th className="py-1.5 font-medium">{weekly ? "Week from" : "Day"}</th><th className="py-1.5 text-right font-medium">Visitors</th><th className="py-1.5 text-right font-medium">Pages opened</th></tr></thead><tbody>{[...bars].reverse().map((b) => <tr key={b.day} className="border-t border-ink/10"><td className="py-1.5">{long(b.day)}</td><td className="py-1.5 text-right tabular-nums">{b.visitors}</td><td className="py-1.5 text-right tabular-nums">{b.views}</td></tr>)}</tbody></table></div>
      </details>
    </div>
  );
}
