"use client";

import type { MouseEvent } from "react";

/** SCROLL TO EXPLORE, or a wish while a festival is on, with a gold light that keeps running down the line. */
export default function ScrollCue({ href, wish, className = "" }: { href: string; wish?: string; className?: string }) {
  // Moves down without putting "#about" in the address, so the address stays clean when it is copied or reloaded
  const go = (e: MouseEvent) => {
    const to = document.getElementById(href.slice(1));
    if (!to || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    to.tabIndex = -1;
    to.style.outline = "none";
    to.focus({ preventScroll: true });
    to.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  return (
    <a href={href} onClick={go} className={`group flex flex-col items-center gap-3 whitespace-nowrap text-[14px] md:text-[17px] ${className}`}>
      <span className="cue-text">{wish ? <><span className="uppercase">{wish}</span><span className="sr-only">. Scroll to explore</span></> : "SCROLL TO EXPLORE"}</span>
      <span aria-hidden className="relative h-12 w-px overflow-hidden md:h-16"><span className="cue-light absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-transparent to-gold" /></span>
    </a>
  );
}
