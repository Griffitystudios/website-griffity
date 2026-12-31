"use client";

import { useEffect, useRef, useState } from "react";

/** Starts the .rise and .draw animations inside it when it scrolls into view. Without JavaScript everything is visible. */
export function InView({ children, className = "", amount = 0.3 }: { children: React.ReactNode; className?: string; amount?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (el.getBoundingClientRect().bottom < 0) return;
    el.dataset.in = "no";
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.dataset.in = "yes";
        observer.disconnect();
      },
      { threshold: amount }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [amount]);
  return <div ref={ref} className={`anim ${className}`}>{children}</div>;
}

/** Counts up from 0 when it comes into view. Keeps letters, so "30k" counts 0k to 30k. "+40%" and "2.5x" stand still. */
export function Count({ value, delay = 0 }: { value: string; delay?: number }) {
  const [shown, setShown] = useState(value);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const end = parseInt(value, 10);
    const el = ref.current!;
    if (!/^\d+(?![\d.,])/.test(value) || matchMedia("(prefers-reduced-motion: reduce)").matches || el.getBoundingClientRect().bottom < 0) return;
    const unit = value.replace(/^\d+/, "");
    setShown(`0${unit}`);
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now() + delay;
      const tick = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - start) / 1500));
        setShown(`${Math.round(end * (1 - (1 - t) ** 3))}${unit}`);
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value, delay]);
  return <span ref={ref}><span aria-hidden>{shown}</span><span className="sr-only">{value}</span></span>;
}
