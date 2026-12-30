"use client";

import { useEffect, useRef, useState } from "react";
import { ENDS, OPENS } from "@/lib/launch";
import styles from "./countdown.module.css";

const LOGO = "M9.93 38.7s-6.81 2.87-7.65 7.04c0 0-1.27 4.95 3.75 7.04 0 0 8.18 1.7 20.47 5.1 1.35.37 5.26 3.31 4.3 7.76-.26 1.2-.91 2.28-1.73 3.19-1.77 1.96-5.63 5.55-9.73 5.04 0 0 5.96 2.82 11-.87.62-.46 1.17-1 1.7-1.57 1.55-1.67 4.32-5.19 4.83-9.29 0 0 .68-9.02-7.49-10.82-5.83-1.28-12.6-2.6-16.02-3.25-2.06-.4-3.95-1.5-4.98-3.16-1.03-1.66-1.34-3.9 1.55-6.21ZM18.1 39.2C8.12 39.2 0 31.1 0 21.13S8.12 3.05 18.1 3.05s18.09 8.11 18.09 18.08S28.08 39.2 18.1 39.2Zm0-31.88c-7.63 0-13.84 6.2-13.84 13.81 0 7.62 6.21 13.82 13.84 13.82 7.62 0 13.83-6.2 13.83-13.82 0-7.62-6.2-13.81-13.83-13.81ZM31.47 5.19a2.6 2.6 0 1 0 0-5.19 2.6 2.6 0 0 0 0 5.19Z";
// The Himalayan ridgeline of the new homepage
const peaks = "0 224 28 193 64 199 101 164 130 171 165 142 191 146 216 181 236 176 263 211 285 220 308 183 331 180 344 129 373 125 390 86 417 88 435 127 463 124 479 158 505 165 526 129 552 122 572 70 586 65 612 30 634 55 662 101 680 118 706 173 727 191 749 168 770 169 792 135 814 140 838 114 864 118 885 154 905 146 926 183 947 185 972 151 991 143 1010 101 1028 95 1050 60 1070 64 1093 104 1117 105 1149 136 1168 145 1189 109 1208 99 1224 44 1252 43 1268 0 1301 12 1328 60 1349 69 1380 98 1412 115 1440 150".split(" ").map(Number);
const ridge = (top: number, scale: number) => { let d = ""; for (let i = 0; i < peaks.length; i += 2) d += `${i ? "L" : "M"}${peaks[i]} ${Math.round(top + peaks[i + 1] * scale)}`; return d; };
const main = ridge(2, 1);
const lower = [[47, 0.87], [95, 0.73], [148, 0.58], [195, 0.45], [242, 0.3]].map(([top, scale]) => ridge(top, scale));
const stars = Array.from({ length: 54 }, (_, i) => [((i * 137.5) % 1440) / 14.4, ((i * i * 53.7 + i * 91) % 540) / 9, [1.6, 2.4, 3.4][i % 3], [0.35, 0.6, 0.8][(i * 7) % 3]]);

type Props = {
  /** The time on the server, so a wrong clock on a computer does not matter */
  now: number;
  /** Address of the old website, only used before the new year */
  oldSite?: string;
  /** The new homepage is already behind this page, or it opens with a new visit, or it is not here yet */
  next: "behind" | "visit" | "soon";
  brand: string;
};

/** Counts down to the new website. The sun rises while the time runs down, and at midnight it is day. */
export default function Countdown({ now, oldSite, next, brand }: Props) {
  const [time, setTime] = useState(now);
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);
  const page = useRef<HTMLDivElement>(null);
  const sun = useRef<HTMLDivElement>(null);
  const last = useRef<HTMLSpanElement>(null);
  const open = time >= OPENS;

  useEffect(() => {
    // Counted from a clock that never jumps
    const start = performance.now();
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const at = now + performance.now() - start;
      setTime(at);
      if (at >= ENDS) return location.reload();
      timer = setTimeout(tick, 1000 - (at % 1000) + 4);
    };
    tick();
    const seen = () => { if (!document.hidden) { clearTimeout(timer); tick(); } };
    document.addEventListener("visibilitychange", seen);
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", seen); };
  }, [now]);

  // At midnight the sun goes up behind the 7
  useEffect(() => {
    if (!open) return;
    const place = () => {
      if (!sun.current || !last.current || !page.current) return;
      const [a, b] = [last.current.getBoundingClientRect(), page.current.getBoundingClientRect()];
      sun.current.style.setProperty("--right", `${b.right - a.left - a.width / 2}px`);
      sun.current.style.setProperty("--bottom", `${b.bottom - a.top - a.height / 2 - page.current.scrollTop}px`);
    };
    const frame = requestAnimationFrame(place);
    document.fonts?.ready.then(place);
    addEventListener("resize", place);
    return () => { cancelAnimationFrame(frame); removeEventListener("resize", place); };
  }, [open]);

  // Nothing behind this page moves while it is open
  useEffect(() => {
    if (gone) return;
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = ""; };
  }, [gone]);

  const enter = () => {
    document.cookie = `welcomed=1; path=/; max-age=172800; samesite=lax`;
    if (next === "visit") return location.reload();
    setLeaving(true);
    setTimeout(() => setGone(true), matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 950);
  };
  if (gone) return null;

  const left = Math.max(0, Math.ceil((OPENS - time) / 1000));
  const numbers = [Math.floor(left / 86400), Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60].map((n) => String(n).padStart(2, "0"));
  // The sun climbs in the last 12 hours, the sky gets warm in the last hour
  const rise = open ? 1 : Math.max(0, 1 - left / 43200);
  const warm = open ? 0 : Math.max(0, 1 - left / 3600);
  const soon = next === "soon";

  return (
    <div ref={page} className={`${styles.page} ${open ? styles.open : ""} ${warm > 0.5 ? styles.warm : ""} ${leaving ? styles.leaving : ""}`} style={{ "--rise": rise.toFixed(4) } as React.CSSProperties}>
      <div aria-hidden className={styles.scene}>
        <div className={styles.dawn} style={{ opacity: warm }} />
        <div className={styles.daylight} />
        <div className={styles.stars} style={{ opacity: open ? 0 : 1 - warm * 0.75 }}>{stars.map(([x, y, size, strength], i) => <i key={i} style={{ left: `${x.toFixed(2)}%`, top: `${y.toFixed(2)}%`, width: size, height: size, opacity: strength }} />)}</div>
        <div ref={sun} className={styles.sun} />
        <svg viewBox="0 0 1440 342" preserveAspectRatio="none" fill="none" className={styles.ridge}>
          <path d={`${main}V342H0Z`} className={styles.hill} />
          {lower.map((d, i) => <path key={i} d={d} stroke="#dba039" strokeOpacity={0.26 - i * 0.04} vectorEffect="non-scaling-stroke" />)}
          <path d={main} stroke="#dba039" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className={styles.edge} />
      </div>

      <div className={styles.content}>
        <header className={styles.top}>
          <svg viewBox="0 0 37 75" role="img" aria-label="Griffity Studios" className={styles.logo}><path fill="#dba039" d={LOGO} /></svg>
          <p className={styles.date}>1 January 2027, 12:00 AM. Nepal time</p>
        </header>
        <p className={styles.label}>{open ? (soon ? "[HAPPY NEW YEAR]" : "[WELCOME]") : "[NEW WEBSITE]"}</p>
        <h1 className={styles.title}>{open ? <>The new Griffity {soon ? "opens" : "is"} <span>{soon ? "very soon." : "open."}</span></> : <>A new Griffity, with the <span>new year.</span></>}</h1>
        {open ? (
          <p aria-label="2027" className={`${styles.numbers} ${styles.year}`}>{["2", "0", "2", "7"].map((n, i) => <span key={i} aria-hidden style={{ animationDelay: `${i * 110}ms` }}><b ref={i === 3 ? last : undefined}>{n}</b></span>)}</p>
        ) : (
          <div role="timer" aria-label={`${Number(numbers[0])} days, ${Number(numbers[1])} hours and ${Number(numbers[2])} minutes until the new website opens`} className={styles.numbers}>
            {numbers.map((n, i) => <span key={i} aria-hidden suppressHydrationWarning><b><i suppressHydrationWarning>{n[0]}</i><i suppressHydrationWarning>{n[1]}</i></b><small>{["DAYS", "HOURS", "MINUTES", "SECONDS"][i]}</small></span>)}
          </div>
        )}
        <div className={styles.bottom}>
          {open ? !soon && <button type="button" onClick={enter} className={`${styles.button} ${styles.gold}`}>ENTER THE NEW SITE</button>
            // A normal link on purpose: it must only be opened when someone presses it
            : oldSite && <a href={oldSite} rel="nofollow" className={styles.button}>VISIT OLD SITE</a>}
          <p className={styles.date}>1 January 2027, 12:00 AM. Nepal time</p>
        </div>
      </div>
      <p className={styles.hidden}>{brand}</p>
    </div>
  );
}
