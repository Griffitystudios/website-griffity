"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "@/components/site/icons";
import { InView } from "@/components/site/in-view";
import type { Testimonial, Title } from "@/lib/content";

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

// How far along the curve each step from the middle sits, and how big and strong the head is there
const steps = [
  { along: 0, size: 138, dim: 1 },
  { along: 0.457, size: 92, dim: 0.8 },
  { along: 0.85, size: 70, dim: 0.55 },
  { along: 1.15, size: 50, dim: 0 },
];
const between = (a: number, b: number, t: number) => a + (b - a) * t;

/** Place on the curve for any position: 0 is the middle, -1 one step left, 1 one step right. */
function place(position: number) {
  const p = Math.min(3, Math.abs(position));
  const i = Math.min(2, Math.floor(p));
  const f = p - i;
  const t = between(steps[i].along, steps[i + 1].along, f);
  // The same curve as the gold line in the drawing below
  const x = (780 * (1 - t) ** 2 * t + 1542 * (1 - t) * t ** 2 + 720 * t ** 3) / 1440;
  const y = 336 * (1 - t) * t ** 2 + 320 * t ** 3;
  return {
    left: `${(50 + Math.sign(position) * x * 100).toFixed(2)}%`,
    top: `${(66 + (y * 250) / 320).toFixed(1)}px`,
    scale: between(steps[i].size, steps[i + 1].size, f) / 138,
    dim: between(steps[i].dim, steps[i + 1].dim, f),
    gold: Math.max(0, 1 - p),
  };
}

const Person = ({ className }: { className: string }) => (
  <svg viewBox="0 0 100 100" className={`absolute inset-0 h-full w-full ${className}`} fill="currentColor" aria-hidden><circle cx="50" cy="37" r="15" /><ellipse cx="50" cy="86" rx="31" ry="28" /></svg>
);

function Head({ who, position, first, onClick }: { who: Testimonial; position: number; first: boolean; onClick: () => void }) {
  const s = place(position);
  const round = (n: number) => n.toFixed(3);
  return (
    <button
      type="button"
      onClick={onClick}
      tabIndex={Math.abs(position) < 0.5 || Math.abs(position) > 2.5 ? -1 : 0}
      aria-label={`Show the words of ${who.name}`}
      className={`${first ? "land " : ""}absolute h-[138px] w-[138px] overflow-hidden rounded-full bg-card`}
      style={{ ...delay(350 + Math.abs(position) * 260), left: s.left, top: s.top, transform: `translate(-50%, -50%) scale(${round(s.scale)})`, opacity: s.dim < 0.5 ? round(s.dim * 2) : 1, zIndex: 10 - Math.round(Math.abs(position)) }}
    >
      <span className="absolute inset-0" style={{ opacity: round(s.dim) }}>
        {who.photo ? (
          <Image src={who.photo} alt="" fill sizes="138px" className="object-cover" />
        ) : (
          <><Person className="text-soft" /><span className="absolute inset-0 bg-card" style={{ opacity: round(s.gold) }}><Person className="text-gold" /></span></>
        )}
      </span>
      <span className="absolute inset-0 rounded-full border-2 border-line" />
      <span className="absolute inset-0 rounded-full border-2 border-gold" style={{ opacity: round(s.gold) }} />
    </button>
  );
}

export default function Testimonials({ title, list }: { title: Title; list: Testimonial[] }) {
  const wrap = (i: number) => ((i % list.length) + list.length) % list.length;
  // `turn` is where we are going, `at` is where the heads are right now
  const [turn, setTurn] = useState(0);
  const [at, setAt] = useState(0);
  const now = useRef(0);

  useEffect(() => {
    if (now.current === turn) return;
    const from = now.current;
    const start = performance.now();
    const time = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 850;
    let frame = requestAnimationFrame(function tick(t) {
      const k = Math.min(1, Math.max(0, (t - start) / time));
      const eased = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
      now.current = k === 1 ? turn : from + (turn - from) * eased;
      setAt(now.current);
      if (k < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [turn]);

  if (!list.length) return null;
  const middle = Math.round(at);
  const active = wrap(turn);
  const arrow = "flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-line transition-colors hover:border-gold hover:text-label md:h-[60px] md:w-[60px]";

  return (
    <section id="testimonials" className="relative overflow-hidden pt-28 text-center md:pt-40 xl:pt-[210px]">
      <InView amount={0.5}>
      <p className="eyebrow rise">[05-TESTIMONIALS]</p>
      <h2 className="title rise mt-1 md:mt-2" style={delay(120)}>{title.white} <br className="md:hidden" /><span className="text-gold">{title.gold}</span></h2>
      </InView>
      <InView amount={0.4}>
      <div className="relative left-1/2 mt-10 h-[215px] w-[760px] -translate-x-1/2 md:mt-14 md:h-[245px] md:w-full md:min-w-[1100px]">
        <div className="absolute left-1/2 top-[66px] h-[300px] w-[300px] -translate-x-1/2 -translate-y-1/2"><div className="rise h-full w-full" style={delay(300)}><div className="glow h-full w-full rounded-full bg-[radial-gradient(circle,#dba03973,transparent_70%)]" /></div></div>
        <svg viewBox="0 0 1440 320" preserveAspectRatio="none" className="open absolute left-0 top-[66px] h-[250px] w-full overflow-visible" fill="none" stroke="#dba039" aria-hidden>
          <path d="M0 320C206 112 460 0 720 0s514 112 720 320" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
          <path d="M0 270C206 72 460 -40 720 -40s514 112 720 310M0 370C206 152 460 40 720 40s514 112 720 330" strokeOpacity=".25" strokeDasharray="2 6" vectorEffect="non-scaling-stroke" />
        </svg>
        {/* Heads keep their own number, so each one travels along the curve instead of being swapped */}
        {Array.from({ length: 7 }, (_, i) => middle - 3 + i).map((n) => <Head key={n} who={list[wrap(n)]} first={turn === 0 && at === 0} position={at - n} onClick={() => setTurn(n)} />)}
      </div>
      <div className="wrap relative">
        {/* All quotes share one space, so the page never jumps when they have different lengths */}
        <div className="rise grid" style={delay(700)} aria-live="polite">
          {list.map((t, i) => (
            <blockquote key={i} aria-hidden={i !== active} className={`col-start-1 row-start-1 mx-auto max-w-[880px] self-center text-[18px] font-medium leading-[1.5] md:leading-[1.35] tracking-[-0.01em] transition-[opacity,transform,filter,visibility] duration-500 md:text-[34px] xl:text-[42px] ${i === active ? "delay-300" : "invisible translate-y-3 opacity-0 blur-[6px]"}`}>“{t.quote}”</blockquote>
          ))}
        </div>
        <div style={delay(850)} className="rise mx-auto mt-10 flex max-w-[620px] items-center justify-between gap-6 md:mt-14 md:gap-12">
          {/* Left moves the heads to the left, right moves them to the right */}
          <button type="button" aria-label="Move left" onClick={() => setTurn(turn - 1)} className={arrow}><ChevronLeft /></button>
          <div className="grid">
            {list.map((t, i) => (
              <p key={i} aria-hidden={i !== active} className={`col-start-1 row-start-1 text-[18px] font-semibold transition-[opacity,visibility] duration-500 md:text-[22px] ${i === active ? "delay-300" : "invisible opacity-0"}`}>{t.name}<span className="mt-1.5 block text-balance text-[14px] font-normal leading-[1.45] text-label md:text-[17px]">{t.role}</span>{t.company && <span className="mt-0.5 block text-balance text-[14px] font-normal leading-[1.45] text-soft md:text-[17px]">{t.company}</span>}</p>
            ))}
          </div>
          <button type="button" aria-label="Move right" onClick={() => setTurn(turn + 1)} className={arrow}><ChevronRight /></button>
        </div>
      </div>
      </InView>
    </section>
  );
}
