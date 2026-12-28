"use client";

import { useEffect, useState } from "react";
import { montserrat } from "@/fonts";

const letters = [..."GRIFFITYSTUDIOS"];

// Plays on the first page of a visit and on refresh, but not when you come back to the homepage from another page.
let opened = false;
export function markOpened() {
  opened = true;
}

/** Opening animation: the name appears letter by letter from the right, then you fly through it into the site. */
export default function Loader() {
  const [show, setShow] = useState(!opened);
  useEffect(markOpened, []);
  if (!show) return null;
  return (
    <div aria-hidden className="loader fixed inset-0 z-[60] flex items-center justify-center overflow-hidden bg-page text-ink" onAnimationEnd={(e) => e.target === e.currentTarget && setShow(false)}>
      <div className={`loader-name flex text-[27px] md:text-[42px] ${montserrat.className}`}>
        {letters.map((letter, i) => (
          <span key={i} className={i < 8 ? "font-semibold" : "font-light"} style={{ animationDelay: `${200 + (letters.length - 1 - i) * 70}ms` }}>{letter}</span>
        ))}
      </div>
    </div>
  );
}
