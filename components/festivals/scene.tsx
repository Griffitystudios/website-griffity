"use client";

import { useEffect, useRef, useState } from "react";
import type { Icon } from "@/lib/festivals/show";
import type { Pieces } from "@/lib/amber/draw";
import FestivalIcon from "./icon";
import css from "./scene.module.css";

const inside = (svg: string) => ({ dangerouslySetInnerHTML: { __html: svg } });

/**
 * Amber in her clothes of the day, beside the drawing of the festival. When it comes into view her clothes drop on and the
 * drawing jumps once. Touch her and she is happy. `className` sets the width. Without a festival she sits alone and looks
 * down now and then. With `small` she is smaller beside the drawing, as on the first screen of the homepage.
 */
export default function FestivalScene({ icon, amber, small, className = "" }: { icon?: Icon; amber: Pieces; small?: boolean; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = box.current!;
    el.dataset.in = "no";
    const observer = new IntersectionObserver(([entry]) => {
      el.dataset.away = entry.isIntersecting ? "no" : "yes";
      if (entry.intersectionRatio >= 0.45 && el.dataset.in === "no") { el.dataset.in = "yes"; setSeen(true); }
    }, { threshold: [0, 0.45] });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const happy = () => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const turn = (part: string, angles: number[], duration: number) => box.current!.querySelector(`.${part}`)!.animate(angles.map((a) => ({ transform: `rotate(${a}deg)` })), { duration, easing: "ease-in-out" });
    turn(css.head, [0, 12, 10, -8, 0], 1300);
    turn(css.tail, [0, -12, 8, -12, 8, -12, 8, -12, 8, 0], 1300);
    turn(css.left, [0, 9, -5, 3, 0], 900);
    turn(css.right, [0, -9, 5, -3, 0], 900);
  };
  return (
    <div ref={box} className={`${css.scene} ${icon?.calm ? css.calm : ""} ${!icon ? css.alone : small ? css.small : ""} pointer-events-none ${className}`}>
      {icon && <div className={css.drawing}><FestivalIcon icon={icon} className="relative" go={seen} /></div>}
      <svg viewBox="0 0 203 262" fill="none" role="img" aria-label={`Amber, the dog of the team${icon ? `, on ${icon.name}` : ""}`} className={css.amber}>
        <g className={css.tail} {...inside(amber.tail)} />
        <g {...inside(amber.body)} />
        {amber.neck && <g className={css.neck} {...inside(amber.neck)} />}
        <g {...inside(amber.tag)} />
        <g className={css.head}>
          <g {...inside(amber.face)} />
          <g className={css.eyes} {...inside(amber.eyes)} />
          <g {...inside(amber.dots)} />
          <g className={css.left} {...inside(amber.left)} />
          <g className={css.right} {...inside(amber.right)} />
          {amber.head && <g className={css.top} {...inside(amber.head)} />}
        </g>
      </svg>
      <button type="button" onClick={happy} aria-label="Say hello to Amber" className={css.hello} />
    </div>
  );
}
