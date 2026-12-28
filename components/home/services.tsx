"use client";

import { useState } from "react";
import Heading from "@/components/site/heading";
import { ArrowRight } from "@/components/site/icons";
import { InView } from "@/components/site/in-view";
import type { Service, Title } from "@/lib/content";

export default function Services({ title, services }: { title: Title; services: Service[] }) {
  const [open, setOpen] = useState(0);
  return (
    <section id="services" className="wrap pt-14 md:pt-20">
      <InView amount={0.15}>
      <Heading label="02-OUR SERVICES" className="rise" gold={title.gold}>{title.white.split(" ")[0]} <br className="md:hidden" />{title.white.split(" ").slice(1).join(" ")} </Heading>
      <ul className="line-end mt-8 md:mt-11">
        {services.map((s, i) => {
          const isOpen = open === i;
          return (
            <li key={s.name} className="line-in" style={{ "--d": `${200 + i * 130}ms` } as React.CSSProperties}>
              <div className="rise">
              <h3>
                <button type="button" aria-expanded={isOpen} aria-controls={`service-${i}`} onClick={() => setOpen(isOpen ? -1 : i)} className="group grid w-full grid-cols-[36px_1fr_24px] items-center gap-x-1 py-4 text-left md:grid-cols-[44px_1fr_minmax(0,270px)_26px] md:gap-x-5 md:py-5 xl:grid-cols-[100px_1fr_478px_26px] xl:px-5">
                  <span className="text-[13px] font-semibold text-soft md:text-[16px]">0{i + 1}</span>
                  <span className={`text-[26px] font-medium leading-tight transition-colors group-hover:text-gold md:text-[34px] xl:text-[48px]`}>{s.name}</span>
                  <span className="hidden text-[15px] leading-[1.45] text-soft md:block xl:text-[18px]">{s.text}</span>
                  <ArrowRight className={`h-6 w-6 text-gold transition-transform duration-300 ${isOpen ? "rotate-90" : ""}`} />
                </button>
              </h3>
              <div id={`service-${i}`} inert={!isOpen} className={`grid transition-[grid-template-rows] duration-300 ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                <ul className="overflow-hidden pl-10 md:pl-16 xl:ml-[618px] xl:mr-5 xl:pl-0">
                  {s.items.map((item, k) => <li key={item} className={`py-2.5 text-[16px] md:text-[19px] xl:text-[24px] ${k ? "border-t border-line" : ""} ${k === s.items.length - 1 ? "mb-5" : ""}`}>{item}</li>)}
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
