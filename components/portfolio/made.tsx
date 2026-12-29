"use client";

import Image from "next/image";
import { useState } from "react";
import { InView } from "@/components/site/in-view";
import { ready } from "@/content/site";
import type { Made as Part } from "@/lib/content";

/** Everything that was made for a client, like "Our services" on the homepage: names on the left, the open one on the right. */
export default function Made({ name, parts }: { name: string; parts: Part[] }) {
  const [open, setOpen] = useState(0);
  return (
    <section className="wrap pt-14 md:pt-20 xl:pt-[130px]">
      <InView amount={0.15}>
        <h2 className="rise text-[34px] font-bold leading-[1.12] tracking-[-0.035em] md:text-[44px] xl:text-[60px]">What we made <br className="md:hidden" />for <span className="text-gold">{name}</span></h2>
        <ul className="rise mt-6 max-md:border-b max-md:border-line md:mt-12 md:grid md:grid-cols-[1fr_minmax(0,52%)] md:gap-x-8" style={{ "--d": "150ms", gridTemplateRows: `repeat(${parts.length}, auto) 1fr` } as React.CSSProperties}>
          {parts.map((part, i) => {
            const on = open === i;
            return (
              <li key={i} className="max-md:border-t max-md:border-line md:contents">
                <h3 className="md:col-start-1" style={{ gridRowStart: i + 1 }}>
                  <button type="button" aria-expanded={on} aria-controls={`made-${i}`} onClick={() => setOpen(i)} className={`flex w-full items-center py-3 text-left text-[26px] font-medium uppercase leading-[1.25] tracking-[-0.01em] transition-colors duration-300 md:py-2.5 md:text-[32px] xl:text-[44px] ${on ? "text-ink" : "text-soft hover:text-ink"}`}>
                    <span aria-hidden className={`h-[2px] shrink-0 bg-gold transition-all duration-300 ${on ? "mr-3.5 w-6 xl:mr-6 xl:w-12" : "mr-0 w-0"}`} />{part.name}
                  </button>
                </h3>
                <div id={`made-${i}`} inert={!on} style={{ gridRow: "1 / -1" }} className={`grid transition-[grid-template-rows,opacity] duration-300 md:col-start-2 md:grid-rows-[1fr] ${on ? "grid-rows-[1fr] md:z-10" : "grid-rows-[0fr] md:opacity-0"}`}>
                  <div className="overflow-hidden">
                    {/* Screens of phones are tall, so each picture keeps its own shape */}
                    {part.pictures.length > 0 && <div className="flex items-start gap-3 pt-1 md:gap-4">{part.pictures.map((p) => <Image key={p.src} src={p} alt="" sizes="(min-width: 768px) 50vw, 100vw" placeholder={p.blurDataURL ? "blur" : "empty"} className="h-auto max-h-[58svh] min-w-0 rounded-[14px] bg-card object-contain md:rounded-[20px]" style={{ flex: `${p.width / p.height} 1 0%`, maxWidth: p.height > p.width ? 340 : undefined }} />)}</div>}
                    {ready(part.text) && <p className="mt-3.5 max-w-[620px] pb-6 text-[16px] leading-[1.55] text-soft md:mt-5 md:pb-0 md:text-[18px] xl:text-[20px]">{part.text}</p>}
                    {!ready(part.text) && <div className="h-6 md:hidden" />}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </InView>
    </section>
  );
}
