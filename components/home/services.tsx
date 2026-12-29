"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import Heading from "@/components/site/heading";
import { LogoMark } from "@/components/site/icons";
import { InView } from "@/components/site/in-view";
import type { Service, Title } from "@/lib/content";

/** Names on the left and the open one on the right. On phones each one opens under its own name. */
export default function Services({ title, services }: { title: Title; services: Service[] }) {
  const [open, setOpen] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  const show = (i: number) => {
    setOpen(i);
    // Only phones need this: closing the one above can push the new one off the top of the screen
    if (matchMedia("(min-width: 768px)").matches) return;
    setTimeout(() => {
      const top = list.current?.children[i]?.getBoundingClientRect().top ?? 100;
      if (top < 90) scrollBy({ top: top - 100, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }, 330);
  };
  if (!services.length) return null;
  return (
    <section id="services" className="wrap pt-14 md:pt-20">
      <InView amount={0.15}>
        <Heading label="02-OUR SERVICES" className="rise" gold={title.gold}>{title.white.split(" ")[0]} <br className="md:hidden" />{title.white.split(" ").slice(1).join(" ")} </Heading>
        <ul ref={list} className="rise mt-8 md:mt-14 md:grid md:grid-cols-[1fr_minmax(0,47%)] md:gap-x-8 xl:mt-16" style={{ "--d": "200ms", gridTemplateRows: `repeat(${services.length}, auto) 1fr` } as React.CSSProperties}>
          {services.map((s, i) => {
            const on = open === i;
            return (
              <li key={s.name} className="md:contents">
                <h3 className="md:col-start-1" style={{ gridRowStart: i + 1 }}>
                  <button type="button" aria-expanded={on} aria-controls={`service-${i}`} onClick={() => show(i)} className={`flex w-full items-center py-[11px] text-left text-[32px] font-medium leading-[1.2] tracking-[-0.01em] transition-colors duration-300 md:text-[36px] xl:text-[clamp(44px,4vw,58px)] ${on ? "text-ink" : "text-soft hover:text-ink"}`}>
                    <span aria-hidden className={`h-[2px] shrink-0 bg-gold transition-all duration-300 ${on ? "mr-3.5 w-6 xl:mr-6 xl:w-12" : "mr-0 w-0"}`} />
                    {s.name}
                  </button>
                </h3>
                <div id={`service-${i}`} inert={!on} style={{ gridRow: "1 / -1" }} className={`grid transition-[grid-template-rows,opacity] duration-300 md:col-start-2 md:grid-rows-[1fr] ${on ? "grid-rows-[1fr] md:z-10" : "grid-rows-[0fr] md:opacity-0"}`}>
                  <div className="overflow-hidden">
                    <div className="relative mt-2 aspect-[1.6] overflow-hidden rounded-[20px] bg-card">
                      {s.photo ? <Image src={s.photo} alt="" fill sizes="(min-width: 768px) 47vw, 100vw" placeholder={s.photo.blurDataURL ? "blur" : "empty"} className="object-cover" /> : <LogoMark className="absolute left-1/2 top-1/2 h-[42%] w-auto -translate-x-1/2 -translate-y-1/2 text-gold" />}
                    </div>
                    <p className="mt-4 text-[16px] leading-[1.5] text-soft md:mt-6 md:text-[18px] xl:mt-7 xl:text-[21px]">{s.text}</p>
                    <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2.5 pb-7 text-[15px] font-medium leading-[1.4] md:mt-6 md:gap-y-3 md:border-t md:border-line md:pb-0 md:pt-6 md:text-[16px] xl:mt-7 xl:pt-7 xl:text-[18px]">
                      {s.items.map((item) => <li key={item}>{item}</li>)}
                    </ul>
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
