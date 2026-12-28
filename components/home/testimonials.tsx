"use client";

import Image from "next/image";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "@/components/site/icons";
import { ready, testimonials } from "@/content/site";

const list = testimonials.filter((t) => ready(t.quote));
// Five places on the arc: position, size and strength
const seats = [
  { left: "6.7%", top: 243, size: 70, dim: 0.55 },
  { left: "25.8%", top: 118, size: 92, dim: 0.8 },
  { left: "50%", top: 66, size: 138, dim: 1 },
  { left: "74.2%", top: 118, size: 92, dim: 0.8 },
  { left: "93.3%", top: 243, size: 70, dim: 0.55 },
];

const Person = ({ active }: { active: boolean }) => (
  <svg viewBox="0 0 100 100" className={`h-full w-full ${active ? "text-gold" : "text-soft"}`} fill="currentColor" aria-hidden><circle cx="50" cy="37" r="15" /><ellipse cx="50" cy="86" rx="31" ry="28" /></svg>
);

export default function Testimonials() {
  const [at, setAt] = useState(0);
  if (!list.length) return null;
  const pick = (offset: number) => (((at + offset) % list.length) + list.length) % list.length;
  const t = list[at];
  const round = "flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-line hover:border-gold hover:text-label md:h-[60px] md:w-[60px]";

  return (
    <section id="testimonials" className="relative overflow-hidden pt-16 text-center md:pt-20">
      <p className="eyebrow">[05-TESTIMONIALS]</p>
      <h2 className="title mt-1 md:mt-2">Words from <br className="md:hidden" />our <span className="text-gold">Clients.</span></h2>
      <div className="relative left-1/2 mt-6 h-[190px] w-[760px] -translate-x-1/2 md:h-[215px] md:w-full md:min-w-[1100px] md:max-w-[1440px]">
        <div className="absolute left-1/2 top-[66px] h-[300px] w-[300px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,#dba03973,transparent_70%)]" />
        <svg viewBox="0 0 1440 320" preserveAspectRatio="none" className="absolute left-0 top-[66px] h-[250px] w-full" fill="none" stroke="#dba039" aria-hidden>
          <path d="M0 320C206 112 460 0 720 0s514 112 720 320" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
          <path d="M0 270C206 72 460 -40 720 -40s514 112 720 310M0 370C206 152 460 40 720 40s514 112 720 330" strokeOpacity=".25" strokeDasharray="2 6" vectorEffect="non-scaling-stroke" />
        </svg>
        {seats.map((s, i) => {
          const who = list[pick(i - 2)];
          const active = i === 2;
          return (
            <button key={i} type="button" tabIndex={active ? -1 : 0} onClick={() => setAt(pick(i - 2))} aria-label={`Show the words of ${who.name}`} className={`absolute -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full border bg-card ${active ? "border-2 border-gold" : "border-line"} ${i === 0 || i === 4 ? "max-md:hidden" : ""}`} style={{ left: s.left, top: s.top, width: s.size, height: s.size }}>
              <span className="block h-full w-full" style={{ opacity: s.dim }}>
                {who.photo ? <Image src={who.photo} alt="" fill sizes="138px" className="object-cover" /> : <Person active={active} />}
              </span>
            </button>
          );
        })}
      </div>
      <div className="wrap relative" aria-live="polite">
        <blockquote className="mx-auto max-w-[880px] text-[25px] font-medium leading-[1.35] tracking-[-0.01em] md:text-[34px] xl:text-[42px]">“{t.quote}”</blockquote>
        <div className="mx-auto mt-6 flex max-w-[440px] items-center justify-between">
          <button type="button" aria-label="Previous" onClick={() => setAt(pick(-1))} className={round}><ChevronLeft /></button>
          <p className="text-[18px] font-semibold md:text-[22px]">{t.name}<span className="block text-[14px] font-normal text-label md:text-[17px]">{t.role}</span></p>
          <button type="button" aria-label="Next" onClick={() => setAt(pick(1))} className={round}><ChevronRight /></button>
        </div>
      </div>
    </section>
  );
}
