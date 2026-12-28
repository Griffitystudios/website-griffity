"use client";

import { useEffect, useRef } from "react";

export * from "./styles";

export const ago = (time: number) => {
  const minutes = Math.round((Date.now() - time) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)} h ago`;
  return new Date(time).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};

export function Dialog({ title, onClose, wide, children }: { title: string; onClose: () => void; wide?: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (!el.open) el.showModal();
  }, []);
  return (
    <dialog ref={ref} aria-label={title} onClose={onClose} onCancel={(e) => { if (e.target !== e.currentTarget) return; onClose(); }} onMouseDown={(e) => e.target === e.currentTarget && ref.current!.close()} className={`m-auto max-h-[90dvh] w-[calc(100%-24px)] overflow-hidden rounded-[18px] border border-ink/10 bg-card p-0 text-ink backdrop:bg-black/60 ${wide ? "max-w-[1040px]" : "max-w-[480px]"}`}>
      <div className="flex max-h-[90dvh] flex-col">
        <div className="flex items-center justify-between border-b border-ink/10 px-5 py-4">
          <h2 className="text-[18px] font-semibold">{title}</h2>
          <button type="button" onClick={() => ref.current!.close()} aria-label="Close" className="-m-2 p-2 text-[22px] leading-none text-soft hover:text-ink">×</button>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
      </div>
    </dialog>
  );
}

export function Message({ text, bad }: { text: string | null; bad?: boolean }) {
  return <p role={bad ? "alert" : "status"} className={`text-[14px] leading-[1.5] ${bad ? "text-red-500" : "text-label"}`}>{text}</p>;
}

export function State({ state, review }: { state: "draft" | "live" | "changed"; review?: boolean }) {
  const text = review ? "Waiting for review" : { draft: "Draft", live: "Live", changed: "Live, with unpublished changes" }[state];
  const colour = review ? "bg-gold" : { draft: "bg-soft", live: "bg-emerald-500", changed: "bg-gold" }[state];
  return <span className="inline-flex items-center gap-2 whitespace-nowrap text-[13px] text-soft"><span className={`h-2 w-2 rounded-full ${colour}`} />{text}</span>;
}

/** Runs an action. Explains it when the website was updated while this page was open. */
export async function call<T>(work: () => Promise<{ ok: true; value: T } | { ok: false; error: string }>) {
  try {
    return await work();
  } catch {
    return { ok: false as const, error: "No answer from the website. Check your internet. If the website was just updated, copy your text and reload the page." };
  }
}
