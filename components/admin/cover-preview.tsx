"use client";

import { useEffect, useRef, useState } from "react";

type Data = Record<string, unknown>;
type Drawn = { pictures: string[]; note?: string; colours?: string[]; words?: string };
export type CoverOf = { collection: string; id: number };

/** The last colours and words, so the fields next to the picture can show them too */
const heard = new Set<(d: Drawn) => void>();
export function useDrawn() {
  const [drawn, setDrawn] = useState<Drawn | null>(null);
  useEffect(() => { heard.add(setDrawn); return () => void heard.delete(setDrawn); }, []);
  return drawn;
}

/** The picture that draws itself, a moment after every change. It is the same drawing as on the website. */
export default function CoverPreview({ data, of }: { data: Data; of: CoverOf }) {
  const [drawn, setDrawn] = useState<Drawn | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  const first = useRef(true);
  const body = JSON.stringify({ ...of, data }, (k, v) => (["__key", "body", "brief", "solution", "result", "quote", "seoDescription"].includes(k) ? undefined : v));

  useEffect(() => {
    const stop = new AbortController();
    setBusy(true);
    const timer = setTimeout(async () => {
      first.current = false;
      try {
        const answer = await fetch("/office/cover", { method: "POST", body, headers: { "Content-Type": "application/json" }, signal: stop.signal });
        const result = await answer.json();
        if (stop.signal.aborted) return;
        if (!answer.ok) setError(result.error ?? "The picture could not be drawn.");
        else { setError(""); setDrawn(result); heard.forEach((tell) => tell(result)); }
      } catch {
        if (stop.signal.aborted) return;
        setError("No answer from the website. Check your internet.");
      }
      setBusy(false);
    }, first.current ? 0 : 450);
    return () => { clearTimeout(timer); stop.abort(); };
  }, [body]);

  const project = of.collection === "projects";
  const [big, middle, small] = drawn?.pictures ?? [];
  const names = project ? ["On the portfolio page", "When someone shares the link", "In the list"] : ["On top of the article, and when someone shares the link", "On the website cards", "In the list"];
  const one = (src: string | undefined, name: string, shape: string) => (
    <figure className="min-w-0">
      <div className={`overflow-hidden rounded-[10px] bg-ink/5 ${shape}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {src && <img src={src} alt={name} className="block h-full w-full object-cover" />}
      </div>
      <figcaption className="mt-1.5 text-[13px] leading-[1.4] text-soft">{name}</figcaption>
    </figure>
  );
  return (
    <div aria-busy={busy} className={`max-w-[680px] space-y-3.5 transition-opacity ${busy && drawn ? "opacity-60" : ""}`}>
      {one(big, names[0], project ? "aspect-[1.3]" : "aspect-[1200/630]")}
      <div className="grid grid-cols-[1.75fr_1fr] items-start gap-3.5">{one(middle, names[1], project ? "aspect-[1200/630]" : "aspect-[1.5]")}{one(small, names[2], project ? "aspect-[1.5]" : "aspect-[1.8]")}</div>
      {error ? <p role="alert" className="text-[14px] text-red-500">{error}</p> : drawn?.note && !project ? <p role="status" className="text-[14px] text-label">{drawn.note}</p> : null}
    </div>
  );
}
