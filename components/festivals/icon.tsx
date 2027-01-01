"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import type { Icon, Part } from "@/lib/festivals/show";

const QUIET = "(prefers-reduced-motion: reduce)";
function subscribe(update: () => void) {
  const m = window.matchMedia(QUIET);
  m.addEventListener("change", update);
  return () => m.removeEventListener("change", update);
}
const css = ([turn, size, x, y]: NonNullable<Part["touch"]>) => `translate(${x}px, ${y}px) rotate(${turn}deg) scale(${size})`;
const place = (x: number, y: number, turn: number) => `translate(${x}px, ${y}px) rotate(${turn}deg)`;
const origin = (pivot: Part["pivot"]): React.CSSProperties =>
  Array.isArray(pivot) ? { transformOrigin: `${pivot[0]}px ${pivot[1]}px` } : { transformBox: "fill-box", transformOrigin: pivot === "b" ? "50% 100%" : pivot === "t" ? "50% 0" : "50% 50%" };

/** The small festival drawing. Touch it: it presses down, jumps, throws things in the air and settles. Times and moves are from Figma. */
export default function FestivalIcon({ icon, className = "", go }: { icon: Icon; className?: string; /** Plays once by itself, a moment after this turns true */ go?: boolean }) {
  const box = useRef<SVGSVGElement>(null);
  const playing = useRef<Animation[]>([]);
  // For people who turned off animations it is just a picture
  const quiet = useSyncExternalStore(subscribe, () => window.matchMedia(QUIET).matches, () => false);

  const play = () => {
    playing.current.forEach((a) => a.cancel());
    const [press, jump, stay, settle] = icon.calm ? [130, 1100, 800, 1300] : [130, 420, 350, 750];
    const duration = press + jump + stay + settle, at = (ms: number) => ms / duration;
    const up = icon.calm ? "ease-in-out" : "cubic-bezier(0.34, 1.56, 0.64, 1)";
    const started: Animation[] = [];
    box.current!.querySelectorAll<SVGGElement>("[data-part]").forEach((g) => {
      const { touch, peak } = icon.parts[Number(g.dataset.part)];
      if (touch && peak) started.push(g.animate([{ transform: css([0, 1, 0, 0]), easing: "ease-out" }, { transform: css(touch), offset: at(press), easing: up }, { transform: css(peak), offset: at(press + jump) }, { transform: css(peak), offset: at(press + jump + stay), easing: "ease-in-out" }, { transform: css([0, 1, 0, 0]) }], duration));
    });
    box.current!.querySelectorAll<SVGGElement>("[data-bit]").forEach((g) => {
      const [, x, y, turn, x2, y2, turn2] = icon.fly[Number(g.dataset.bit)];
      const start = place(150, 132, 0);
      started.push(g.animate([{ transform: start, opacity: 0 }, { transform: start, opacity: 0, offset: at(press), easing: up }, { transform: place(x, y, turn), opacity: 1, offset: at(press + jump) }, { transform: place(x, y, turn), opacity: 1, offset: at(press + jump + stay), easing: "ease-in-out" }, { transform: place(x2, y2, turn2), opacity: 0 }], duration));
    });
    playing.current = started;
  };

  const first = useRef(play);
  first.current = play;
  useEffect(() => {
    if (!go || window.matchMedia(QUIET).matches) return;
    const timer = setTimeout(() => box.current && first.current(), 2600);
    return () => clearTimeout(timer);
  }, [go]);

  const picture = (
    <svg ref={box} viewBox="0 0 300 190" fill="none" aria-hidden className="block w-full overflow-visible">
      {icon.fly.map((f, i) => <g key={i} data-bit={i} opacity="0" className="pointer-events-none" dangerouslySetInnerHTML={{ __html: icon.burst[f[0]] }} />)}
      {icon.parts.map((p, i) => <g key={i} data-part={i} style={p.touch && origin(p.pivot)} dangerouslySetInnerHTML={{ __html: p.svg }} />)}
    </svg>
  );
  const look = `festival block ${className}`;
  if (quiet) return <span className={look} style={icon.colours}>{picture}</span>;
  // The button is only as big as the drawing itself, so it does not cover what is next to it
  return <span className={`${look} pointer-events-none`} style={icon.colours}>{picture}<button type="button" onClick={play} aria-label={`${icon.name}, play the animation`} className="pointer-events-auto absolute bottom-0 left-[11%] h-[64%] w-[78%] cursor-pointer rounded-[12px] [-webkit-tap-highlight-color:transparent]" /></span>;
}
