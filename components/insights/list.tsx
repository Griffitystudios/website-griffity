"use client";

import Link from "next/link";
import { useState } from "react";
import Cover from "@/components/site/cover";
import type { ArticleItem } from "@/types";

export type Row = { slug: string; title: string; topic: string; date: string; covers?: ArticleItem["covers"]; drawn?: boolean };
const STEP = 8;

export default function ArticleList({ rows, topics }: { rows: Row[]; topics?: readonly string[] }) {
  const [topic, setTopic] = useState("All");
  const [count, setCount] = useState(STEP);
  const found = topic === "All" ? rows : rows.filter((r) => r.topic === topic);
  return (
    <>
      {topics && (
        <div className="wrap flex flex-wrap gap-x-5 gap-y-2 pb-7 pt-9 md:gap-x-8 md:pb-12 md:pt-16">
          {["All", ...topics].map((t) => (
            <button key={t} type="button" aria-pressed={t === topic} onClick={() => { setTopic(t); setCount(STEP); }} className={`border-b-2 pb-1 text-[16px] font-medium md:text-[20px] ${t === topic ? "border-gold text-label" : "border-transparent hover:text-label"}`}>{t}</button>
          ))}
        </div>
      )}
      <ul className="border-b border-line">
        {found.slice(0, count).map((r) => (
          <li key={r.slug} className="border-t border-line">
            <Link href={`/blogs/${r.slug}`} className="group block transition-colors hover:bg-card">
              <article className="wrap flex items-center gap-4 py-5 md:gap-8 md:py-7 xl:gap-12 xl:py-8">
                <p className="hidden w-[150px] shrink-0 text-[15px] leading-[1.6] text-soft xl:block"><span className="block font-semibold text-label">{r.topic.toUpperCase()}</span>{r.date}</p>
                <div className="min-w-0 flex-1">
                  <p className="mb-1 text-[12px] font-semibold text-label md:text-[14px] xl:hidden">{r.topic.toUpperCase()}&nbsp; ·&nbsp; {r.date}</p>
                  <h3 className="text-[17px] font-medium leading-[1.22] tracking-[-0.02em] transition-colors group-hover:text-gold md:text-[26px] xl:text-[36px]">{r.title}</h3>
                </div>
                <Cover article={r} shape="list" sizes="(min-width: 768px) 260px, 96px" className="h-[62px] w-[112px] shrink-0 rounded-[10px] transition-[width,height] duration-300 md:h-[112px] md:w-[200px] xl:h-[132px] xl:w-[240px] xl:group-hover:h-[160px] xl:group-hover:w-[290px]" />
              </article>
            </Link>
          </li>
        ))}
      </ul>
      {found.length > count && (
        <div className="flex justify-center pt-8 md:pt-14"><button type="button" onClick={() => setCount(count + STEP)} className="btn-gold">LOAD MORE</button></div>
      )}
      <div className="h-14 md:h-[110px]" />
    </>
  );
}
