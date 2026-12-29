"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import type { Img } from "@/lib/cms/media";

/** How far the film moves for every pixel that is scrolled */
const SPEED = 0.4;

function Strip({ files, reverse, className }: { files: Img[]; reverse?: boolean; className: string }) {
  // A short list is repeated until it is long enough for the whole pull
  const row = files.length ? Array.from({ length: Math.max(files.length, Math.ceil(7 / files.length) * files.length) }, (_, i) => files[i % files.length]) : [];
  if (!row.length) return null;
  return (
    <div className={`film ${reverse ? "reverse" : ""} absolute left-[-6%] w-[112%] overflow-hidden py-[27px] md:py-[31px] ${className}`}>
      <div className="film-track">
        {[...row, ...row].map((f, i) => (
          <Image key={i} src={f.src} alt="" width={420} height={300} className="mr-4 h-[104px] w-[150px] object-cover md:mr-9 md:h-[190px] md:w-[280px]" />
        ))}
      </div>
    </div>
  );
}

export default function FilmStrips({ strips: [one, two] }: { strips: Img[][] }) {
  const ref = useRef<HTMLElement>(null);
  // Nothing moves by itself: scrolling pulls the top strip to the left and the bottom one to the right, and back again
  useEffect(() => {
    const section = ref.current;
    if (!section || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const move = () => {
      frame = 0;
      const box = section.getBoundingClientRect();
      if (box.bottom < -200 || box.top > innerHeight + 200) return;
      section.style.setProperty("--pull", `${((innerHeight - box.top - box.height / 2 - innerHeight / 2) * SPEED).toFixed(1)}px`);
    };
    const ask = () => { frame ||= requestAnimationFrame(move); };
    move();
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", ask);
    return () => {
      removeEventListener("scroll", ask);
      removeEventListener("resize", ask);
      cancelAnimationFrame(frame);
    };
  }, []);
  if (!one.length && !two.length) return null;
  return (
    <section ref={ref} aria-hidden className="relative mt-16 h-[420px] overflow-hidden md:mt-20 md:h-[760px]">
      <Strip files={one} className="top-[50px] rotate-[6deg] md:top-[90px] md:rotate-[4deg]" />
      <Strip files={two} reverse className="top-[225px] -rotate-[10deg] md:top-[410px] md:-rotate-[7deg]" />
    </section>
  );
}
