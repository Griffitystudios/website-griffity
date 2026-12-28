"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { day } from "./dates";
import { call } from "@/components/admin/ui";

export * from "./dates";
export * from "./time";
export type Result<T = unknown> = { ok: true; value: T } | { ok: false; error: string };
export const Label = ({ text, help, children }: { text: string; help?: string; children: React.ReactNode }) => <label className="block text-[14px] font-medium"><span className="mb-1.5 block">{text}</span>{children}{help && <span className="mt-1.5 block text-[13px] font-normal text-soft">{help}</span>}</label>;
export const Tick = ({ text, checked, onChange }: { text: string; checked: boolean; onChange: (on: boolean) => void }) => <label className="flex items-center gap-3 text-[14px]"><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 shrink-0 accent-gold" />{text}</label>;

/** Sends something to the server and refreshes the page. The error is shown where the form is. */
export function useSend() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const send = async (work: () => Promise<Result>, then?: () => void) => {
    setBusy(true);
    setError("");
    const r = await call<unknown>(work);
    setBusy(false);
    if (!r.ok) { setError(r.error); return false; }
    then?.();
    router.refresh();
    return true;
  };
  return { busy, error, setError, send };
}

export const span = (first: string, last: string) => (first === last ? day(first) : `${day(first, first.slice(0, 4) !== last.slice(0, 4))} to ${day(last)}`);
export const amount = (days: number) => `${days} ${days === 1 ? "day" : "days"}`;

export const length = (minutes: number) => `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")} min`;
