"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import Heading from "@/components/site/heading";
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight } from "@/components/site/icons";
import { InView } from "@/components/site/in-view";
import type { Project, Title } from "@/lib/content";


const delay = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

const Go = () => (
  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gold text-navy md:h-16 md:w-16"><ArrowUpRight /></span>
);

export default function Portfolio({ title, works }: { title: Title; works: Project[] }) {
  const [open, setOpen] = useState(0);
  const [slide, setSlide] = useState(0);
  const strip = useRef<HTMLUListElement>(null);
  const move = (by: number) => setOpen((open + by + works.length) % works.length);
  const round = "flex h-[52px] w-[52px] items-center justify-center rounded-full border border-line hover:border-gold hover:text-label xl:h-[60px] xl:w-[60px]";

  if (!works.length) return null;
  return (
    <section id="portfolio" className="pt-10 md:pt-12">
      <InView amount={0.5} className="wrap flex items-end justify-between">
        <Heading label="03-PORTFOLIO" className="rise" gold={title.gold}>{title.white} <br className="md:hidden" /></Heading>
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
              <Image src={p.pics.home} alt="" fill sizes="700px" placeholder={p.pics.home.blurDataURL ? "blur" : "empty"} className="object-cover" style={{ objectPosition: p.focus }} />
              {/* A drawn picture has its own narrow shape for closed cards */}
              {p.drawn && <Image src={p.pics.closed} alt="" fill sizes="(min-width: 768px) 170px, 1px" className={`object-cover transition-opacity duration-500 ${isOpen ? "opacity-0" : ""}`} />}
              <div className={`absolute inset-0 transition-colors duration-500 ${isOpen ? "bg-gradient-to-t from-[#04121af2] via-[#04121a99] via-25% to-transparent to-55%" : "bg-[#041219cc]"}`} />
              {isOpen ? (
                <Link href={`/portfolio/${p.slug}`} className="absolute inset-0 flex items-end justify-between gap-4 p-6 xl:p-8">
                  <span className="min-w-0"><span className="block text-[14px] font-medium text-gold">{p.type}</span><span className="block text-[28px] font-medium leading-tight xl:text-[40px]">{p.short}</span></span>
                  <Go />
                </Link>
              ) : (
                <button type="button" onClick={() => setOpen(i)} onMouseEnter={() => setOpen(i)} aria-label={`Show ${p.name}`} className="absolute inset-0">
                  <span className="absolute left-1/2 top-7 h-2 w-2 -translate-x-1/2 rounded-full bg-gold" />
                  {/* Runs up from the bottom and stops before the dot; a very long name takes two lines */}
                  <span className="absolute bottom-7 left-1/2 flex h-0 w-[325px] origin-left -rotate-90 items-center text-left text-[17px] font-medium leading-[1.25] xl:w-[465px] xl:text-[21px]"><span className="line-clamp-2">{p.short}</span></span>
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
            <Image src={p.pics.home} alt="" fill sizes="430px" placeholder={p.pics.home.blurDataURL ? "blur" : "empty"} className="object-cover" style={{ objectPosition: p.focus }} />
            <Link href={`/portfolio/${p.slug}`} className="absolute inset-0 flex items-end justify-between gap-3 bg-gradient-to-t from-[#04121af2] via-[#04121a99] via-25% to-transparent to-55% p-4">
              <span><span className="block text-[13px] font-medium text-gold">{p.type}</span><span className="block text-[23px] font-medium leading-tight">{p.short}</span></span>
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
