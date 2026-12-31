"use client";

import { useEffect } from "react";

/** Opens the page at one of its parts. Pictures above it can still push it down, so it looks again until the visitor moves. */
export default function OpenAt({ id }: { id: string }) {
  useEffect(() => {
    const go = () => document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
    const timers = [0, 150, 500, 1200, 2500].map((ms) => setTimeout(go, ms));
    const stop = () => timers.forEach(clearTimeout);
    const moves = ["wheel", "touchstart", "keydown", "pointerdown"];
    moves.forEach((m) => window.addEventListener(m, stop, { passive: true }));
    return () => { stop(); moves.forEach((m) => window.removeEventListener(m, stop)); };
  }, [id]);
  return null;
}
