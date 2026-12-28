"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import Heading from "@/components/site/heading";
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight } from "@/components/site/icons";
import { InView } from "@/components/site/in-view";
import { getProject } from "@/content/projects";

const works = ["eureka-traders", "griffity-magazine", "aitc-international", "wardrobe-app", "mystique-kathmandu", "griffity-calendar-2024"].map((slug) => getProject(slug)!);

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

const Go = () => (
  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gold text-navy md:h-16 md:w-16"><ArrowUpRight /></span>
);

export default function Portfolio() {
  const [open, setOpen] = useState(0);
  const [slide, setSlide] = useState(0);
  const strip = useRef<HTMLUListElement>(null);
  const move = (by: number) => setOpen((open + by + works.length) % works.length);
  const round = "flex h-[52px] w-[52px] items-center justify-center rounded-full border border-line hover:border-gold hover:text-label xl:h-[60px] xl:w-[60px]";

  return (
    <section id="portfolio" className="pt-10 md:pt-12">
      <InView amount={0.5} className="wrap flex items-end justify-between">
        <Heading label="03-PORTFOLIO" className="rise" gold="Griffity,">Built by <br className="md:hidden" /></Heading>
        <div className="rise hidden gap-3.5 md:flex" style={delay(200)}>
          <button type="button" aria-label="Previous project" onClick={() => move(-1)} className={round}><ChevronLeft /></button>
          <button type="button" aria-label="Next project" onClick={() => move(1)} className={round}><ChevronRight /></button>
        </div>
      </InView>

      {/* Tablet and PC: one open project, the rest closed */}
      <InView amount={0.3} className="wrap mt-12 hidden h-[420px] gap-2.5 md:flex xl:h-[560px] xl:gap-3.5">
        {works.map((p, i) => {
          const isOpen = i === open;
          return (
            <div key={p.slug} className={`deal relative overflow-hidden rounded-[22px] text-white transition-[flex-grow] duration-500 ease-out ${isOpen ? "grow-[5.4]" : "grow"}`} style={{ flexBasis: 0, ...delay(i * 130) }}>
              <Image src={p.image} alt="" fill sizes="600px" placeholder="blur" className="object-cover" style={{ objectPosition: p.focus }} />
              <div className={`absolute inset-0 transition-colors duration-500 ${isOpen ? "bg-gradient-to-t from-[#04121acc] via-transparent to-transparent" : "bg-[#0412198c]"}`} />
              {isOpen ? (
                <Link href={`/portfolio/${p.slug}`} className="absolute inset-0 flex items-end justify-between gap-4 p-6 xl:p-8">
                  <span className="min-w-0"><span className="block text-[14px] font-medium text-gold">{p.type}</span><span className="block text-[28px] font-medium leading-tight xl:text-[40px]">{p.name}</span></span>
                  <Go />
                </Link>
              ) : (
                <button type="button" onClick={() => setOpen(i)} onMouseEnter={() => setOpen(i)} aria-label={`Show ${p.name}`} className="absolute inset-0">
                  <span className="absolute left-1/2 top-7 h-2 w-2 -translate-x-1/2 rounded-full bg-gold" />
                  <span className="absolute bottom-7 left-1/2 origin-left -rotate-90 whitespace-nowrap text-[17px] font-medium xl:text-[21px]">{p.name}</span>
                </button>
              )}
            </div>
          );
        })}
      </InView>
      <InView amount={0.4} className="mt-12 hidden justify-center md:flex"><div className="rise"><Link href="/portfolio" className="btn-gold">EXPLORE WORKS</Link></div></InView>

      {/* Phone: swipe */}
      <InView amount={0.3} className="md:hidden">
      <ul
        ref={strip}
        onScroll={() => {
          const el = strip.current!;
          setSlide(Math.min(works.length - 1, Math.round(el.scrollLeft / (el.scrollWidth / works.length))));
        }}
        className="no-scrollbar mt-7 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-6 px-6"
      >
        {works.map((p, i) => (
          <li key={p.slug} style={delay(i * 160)} className="deal relative h-[340px] w-[286px] shrink-0 snap-start overflow-hidden rounded-[22px] text-white">
            <Image src={p.image} alt="" fill sizes="286px" placeholder="blur" className="object-cover" style={{ objectPosition: p.focus }} />
            <Link href={`/portfolio/${p.slug}`} className="absolute inset-0 flex items-end justify-between gap-3 bg-gradient-to-t from-[#04121acc] via-transparent to-transparent p-4">
              <span><span className="block text-[13px] font-medium text-gold">{p.type}</span><span className="block text-[23px] font-medium leading-tight">{p.name}</span></span>
              <Go />
            </Link>
          </li>
        ))}
      </ul>
      </InView>
      <div className="wrap mt-5 flex items-center justify-between md:hidden">
        <div className="flex gap-1.5" aria-hidden>{works.map((p, i) => <span key={p.slug} className={`h-[7px] rounded-full bg-gold transition-all ${i === slide ? "w-6" : "w-[7px] opacity-40"}`} />)}</div>
        <Link href="/portfolio" className="flex items-center gap-2.5 py-2 text-[15px] font-medium">EXPLORE WORKS <ArrowRight className="h-5 w-5 text-gold" /></Link>
      </div>
    </section>
  );
}
