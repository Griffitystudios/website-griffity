"use client";

import { Empty } from "@/components/office/amber-says";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LuArrowDown, LuArrowUp, LuGripVertical } from "react-icons/lu";
import { onHomepage, orderContent } from "@/app/office/actions";
import { ago, box, call, input, Message, State } from "./ui";

export type Row = { id: number; title: string; subtitle: string; image: string; state: "draft" | "live" | "changed"; review: boolean; at: number; by: string; date?: string; later?: boolean; /** Only for things that can be on the homepage */ home?: boolean };

export default function ItemList({ collection, start, canOrder }: { collection: string; start: Row[]; canOrder: boolean }) {
  const router = useRouter();
  const [rows, setRows] = useState(start);
  const [search, setSearch] = useState("");
  const [dragged, setDragged] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const found = rows.filter((r) => `${r.title} ${r.subtitle}`.toLowerCase().includes(search.toLowerCase()));
  const order = canOrder && !search;

  const store = async (next: Row[]) => {
    const r = await call(() => orderContent(collection, next.map((x) => x.id)));
    setError(r.ok ? "" : r.error);
    setSaved(r.ok);
    if (!r.ok) setRows(start);
    router.refresh();
  };
  const home = async (row: Row) => {
    const set = (on: boolean) => setRows((all) => all.map((x) => (x.id === row.id ? { ...x, home: on } : x)));
    set(!row.home);
    const r = await call(() => onHomepage(collection, row.id, !row.home));
    setError(r.ok ? "" : r.error);
    setSaved(r.ok);
    if (!r.ok) set(!!row.home);
    router.refresh();
  };
  const move = (from: number, to: number, keep = true) => {
    const next = [...rows];
    next.splice(to, 0, ...next.splice(from, 1));
    setRows(next);
    if (keep) store(next);
    return next;
  };

  return (
    <>
      {rows.length > 6 && <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search" aria-label="Search" className={`${input} mb-4 max-w-[320px]`} />}
      {error && <div className="mb-3"><Message bad text={error} /></div>}
      <p role="status" className={saved ? "mb-3 text-[14px] text-soft" : "sr-only"}>{saved && "Saved. Reload the website page if you have it open."}</p>
      {!found.length ? (rows.length ? <p className={`${box} px-5 py-14 text-center text-[15px] text-soft`}>Nothing found.</p> : <Empty title="Nothing here yet" text="Amber's folder is empty. Add the first one, and she keeps it safe." />) : (
        <ul className={`${box} divide-y divide-ink/10 overflow-hidden`}>
          {found.map((r, i) => (
            <li key={r.id} draggable={order && dragged === i} onDragOver={(e) => { if (dragged === null) return; e.preventDefault(); if (dragged !== i) { move(dragged, i, false); setDragged(i); } }} onDragEnd={() => { setDragged(null); store(rows); }} className={`flex items-center gap-1 pl-2 pr-2 md:gap-2 md:pr-4 ${dragged === i ? "bg-gold/10" : ""}`}>
              {order && <span onPointerDown={() => setDragged(i)} onPointerUp={() => setDragged(null)} className="hidden cursor-grab p-1.5 text-soft md:block" title="Drag to change the order"><LuGripVertical /></span>}
              <Link href={`/office/website/${collection}/${r.id}`} draggable={false} className="group flex min-w-0 flex-1 items-center overflow-hidden gap-3.5 py-3 md:gap-4">
                {r.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.image.endsWith(".svg") ? r.image : `/_next/image?url=${encodeURIComponent(r.image)}&w=256&q=75`} alt="" loading="lazy" className={`checks h-[44px] w-[62px] shrink-0 rounded-[7px] ${r.image.endsWith(".svg") ? "object-contain p-1.5" : "object-cover"}`} />
                )}
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-[15px] font-medium leading-[1.35] group-hover:text-label">{r.title || "No name"}</span>
                  <span className="block truncate text-[13px] text-soft">{[r.subtitle, r.date].filter(Boolean).join(" · ")}</span>
                  <span className="mt-0.5 block md:hidden"><State state={r.state} review={r.review} /></span>
                </span>
                <span className="hidden w-[215px] shrink-0 md:block">{r.later && r.state === "live" ? <span className="inline-flex items-center gap-2 text-[13px] text-soft"><span className="h-2 w-2 rounded-full bg-sky-500" />Goes live on its date</span> : <State state={r.state} review={r.review} />}</span>
                <span className="hidden w-[180px] shrink-0 truncate text-right text-[13px] text-soft lg:block" suppressHydrationWarning>{ago(r.at)} · {r.by}</span>
              </Link>
              {r.home !== undefined && <button type="button" aria-pressed={r.home} aria-label={`${r.title} on the homepage`} disabled={!canOrder} onClick={() => home(r)} className={`w-[106px] shrink-0 rounded-full border py-1 text-center text-[12.5px] transition-colors disabled:cursor-not-allowed ${r.home ? "border-gold text-label" : "border-ink/20 text-soft hover:border-ink/50"}`}>Homepage{r.home ? " ✓" : ""}</button>}
              {order && (
                <span className="flex flex-col text-soft">
                  <button type="button" aria-label={`Move ${r.title} up`} disabled={i === 0} onClick={() => move(i, i - 1)} className="p-1 hover:text-ink disabled:opacity-20"><LuArrowUp /></button>
                  <button type="button" aria-label={`Move ${r.title} down`} disabled={i === rows.length - 1} onClick={() => move(i, i + 1)} className="p-1 hover:text-ink disabled:opacity-20"><LuArrowDown /></button>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
