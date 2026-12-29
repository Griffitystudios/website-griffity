"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { pairDoor } from "@/app/office/actions";
import { gold, Message } from "@/components/admin/ui";
import { useSend } from "./form";

/** Stands at the door all day: the time, and a code that changes every 10 seconds */
export default function DoorScreen() {
  const [picture, setPicture] = useState("");
  const [problem, setProblem] = useState("");
  const [time, setTime] = useState<Date | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const load = async () => {
      let wait = 3000;
      try {
        const r = await fetch("/door/code", { cache: "no-store", signal: AbortSignal.timeout(8000) });
        if (r.status === 403) { location.reload(); return; }
        const d = (await r.json()) as { picture: string; next: number };
        setPicture(d.picture); setProblem("");
        wait = Math.max(400, d.next + 150);
      } catch { setPicture(""); setProblem("No internet. Trying again…"); }
      if (!stopped) timer = setTimeout(load, wait);
    };
    load();
    const tick = setInterval(() => setTime(new Date()), 1000);
    // Keeps the tablet awake
    let lock: { release: () => Promise<void> } | undefined;
    const awake = () => { if (document.visibilityState === "visible") navigator.wakeLock?.request("screen").then((l) => { lock = l; }).catch(() => {}); };
    awake();
    document.addEventListener("visibilitychange", awake);
    return () => { stopped = true; clearTimeout(timer); clearInterval(tick); document.removeEventListener("visibilitychange", awake); lock?.release().catch(() => {}); };
  }, []);
  const show = (o: Intl.DateTimeFormatOptions) => time?.toLocaleString("en-GB", { ...o, timeZone: "Asia/Kathmandu" });
  return (
    <>
      <p className="text-[clamp(40px,9vmin,84px)] font-light leading-none tabular-nums">{show({ hour: "numeric", minute: "2-digit", hour12: true })?.toUpperCase() ?? "\u00a0"}</p>
      <p className="mb-[4vmin] mt-2 text-[clamp(16px,2.6vmin,24px)] text-soft">{show({ weekday: "long", day: "numeric", month: "long" }) ?? "\u00a0"}</p>
      <div className="flex aspect-square w-[min(56vmin,520px)] items-center justify-center rounded-[24px] bg-white p-[2.4vmin]">{picture ? <img src={picture} alt="Code to check in" className="h-full w-full" /> : <span className="px-6 text-[18px] text-[#030d13]">{problem || "One moment…"}</span>}</div>
      <p className="mt-[4vmin] text-[clamp(18px,3vmin,28px)] font-medium">Scan with your phone to check in or out</p>
    </>
  );
}

export function Pair({ link }: { link: string }) {
  const router = useRouter();
  const { busy, error, send } = useSend();
  return <div className="max-w-[440px]"><h1 className="text-[26px] font-semibold">Door screen</h1><p className="mb-6 mt-2 text-soft">Use this device as the screen at the office door? A screen that was set up before stops working.</p>{error && <div className="mb-4"><Message bad text={error} /></div>}<button type="button" disabled={busy} onClick={() => send(() => pairDoor(link), () => router.replace("/door"))} className={gold}>Use this device</button></div>;
}
