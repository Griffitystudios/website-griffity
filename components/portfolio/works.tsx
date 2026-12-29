"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight } from "@/components/site/icons";
import type { Project } from "@/lib/content";

const STEP = 6;

const Picture = ({ p, shape, sizes }: { p: Project; shape: "card" | "small"; sizes: string }) => <Image src={p.pics[shape]} alt="" fill sizes={sizes} placeholder={p.pics[shape].blurDataURL ? "blur" : "empty"} className="object-cover" style={{ objectPosition: p.focus }} />;

/** Filters, then up to four works with big pictures, and the rest as a list like on Insights. */
export default function Works({ projects, groups }: { projects: Project[]; groups: readonly string[] }) {
  const [filter, setFilter] = useState("All");
  const [count, setCount] = useState(STEP);
  const available = ["All", ...groups].filter((f) => f === "All" || projects.some((p) => p.groups.includes(f)));
  // "All" leaves out the first project, because it is already the big one above
  const found = filter === "All" ? projects.slice(1) : projects.filter((p) => p.groups.includes(filter));
  const big = found.length === 1 ? 1 : Math.min(4, found.length - (found.length % 2));
  const pairs = [found.slice(0, Math.min(big, 2)), found.slice(2, big)].filter((pair) => pair.length > 0);
  const list = found.slice(big);

  return (
    <>
      <div className="wrap flex flex-wrap gap-x-5 gap-y-2 pb-7 pt-9 md:gap-x-8 md:pb-12 md:pt-16">
        {available.map((f) => (
          <button key={f} type="button" aria-pressed={f === filter} onClick={() => { setFilter(f); setCount(STEP); }} className={`border-b-2 pb-1 text-[16px] font-medium md:text-[20px] ${f === filter ? "border-gold text-label" : "border-transparent hover:text-label"}`}>{f}</button>
        ))}
      </div>
      <div aria-live="polite" className="border-b border-line">
        {pairs.map((pair) => (
          <ul key={pair[0].slug} className="border-t border-line max-md:divide-y max-md:divide-line">
            <li className="md:wrap md:grid md:grid-cols-2 md:gap-7 md:py-10 xl:gap-12 xl:py-14">
              {pair.map((p) => (
                <Link key={p.slug} href={`/portfolio/${p.slug}`} className="group block px-6 py-7 max-md:border-line max-md:[&+a]:border-t md:p-0">
                  <span className="relative block aspect-[1.22] overflow-hidden rounded-[10px] bg-card md:aspect-[1.3]"><Picture p={p} shape="card" sizes="(min-width: 768px) 46vw, 100vw" /></span>
                  <span className="mt-4 flex items-end justify-between gap-4 md:mt-5">
                    <span>
                      <span className="block text-[13px] font-semibold text-label md:text-[14px] xl:text-[16px]">{p.type}</span>
                      <span className="mt-0.5 block text-[24px] font-medium leading-[1.18] tracking-[-0.02em] transition-colors group-hover:text-gold md:text-[26px] xl:text-[36px]">{p.name}</span>
                    </span>
                    <ArrowUpRight className="h-7 w-7 shrink-0 text-gold transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 xl:h-9 xl:w-9" />
                  </span>
                </Link>
              ))}
            </li>
          </ul>
        ))}
        <ul>
          {list.slice(0, count).map((p) => (
            <li key={p.slug} className="border-t border-line">
              <Link href={`/portfolio/${p.slug}`} className="group block transition-colors hover:bg-card">
                <span className="wrap flex items-center gap-4 py-5 md:gap-8 md:py-7 xl:gap-12 xl:py-8">
                  <span className="hidden w-[150px] shrink-0 text-[15px] font-semibold text-label xl:block">{p.type}</span>
                  <span className="min-w-0 flex-1">
                    <span className="mb-1 block text-[12px] font-semibold text-label md:text-[14px] xl:hidden">{p.type}</span>
                    <span className="block text-[20px] font-medium leading-[1.22] tracking-[-0.02em] transition-colors group-hover:text-gold md:text-[28px] xl:text-[44px]">{p.name}</span>
                  </span>
                  <span className="relative block h-[92px] w-[92px] shrink-0 overflow-hidden rounded-[10px] bg-card transition-[width,height] duration-300 md:h-[125px] md:w-[180px] xl:h-[140px] xl:w-[210px] xl:group-hover:h-[190px] xl:group-hover:w-[300px]"><Picture p={p} shape="small" sizes="(min-width: 768px) 300px, 92px" /></span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      {list.length > count && <div className="flex justify-center pt-8 md:pt-14"><button type="button" onClick={() => setCount(count + STEP)} className="btn-gold">SHOW MORE WORKS</button></div>}
    </>
  );
}
