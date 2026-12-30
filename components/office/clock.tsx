"use client";

import { useEffect, useState } from "react";
import { enDate, npDate } from "@/lib/nepali";

/** Nepal has one time, 5 hours and 45 minutes ahead of UTC, all year */
const nepal = (at: number) => new Date(at + 5.75 * 3600_000);

/** Today in both calendars, and the time in Nepal. It goes by the clock of the server, so a wrong clock on a computer does not matter. */
export default function Clock({ now }: { now: number }) {
  const [at, setAt] = useState(now);
  useEffect(() => {
    // How long this page has been open does not depend on the clock of the computer either
    const start = performance.now();
    let shift = 0;
    // A laptop that slept asks again when it wakes up
    const woke = () => { if (document.visibilityState === "visible") fetch("/office/time", { cache: "no-store" }).then((r) => r.json()).then((r: { now: number }) => { shift = r.now - (now + performance.now() - start); }).catch(() => {}); };
    const real = () => setAt(now + performance.now() - start + shift);
    const run = setInterval(real, 1000);
    document.addEventListener("visibilitychange", woke);
    return () => { clearInterval(run); document.removeEventListener("visibilitychange", woke); };
  }, [now]);
  const day = nepal(at).toISOString().slice(0, 10);
  const time = nepal(at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit", timeZone: "UTC" });
  return (
    <div className="text-left md:text-right">
      <p lang="ne" className="text-[20px] font-medium leading-snug text-label md:text-[23px]">{npDate(day, true)}</p>
      <p className="mt-0.5 text-[14.5px] text-soft">{enDate(day, true)}</p>
      <p suppressHydrationWarning className="mt-0.5 text-[15px] font-medium tabular-nums" aria-label="Time in Nepal">{time}</p>
    </div>
  );
}
