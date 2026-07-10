"use client";

import { useEffect, useMemo, useState } from "react";
import { montserrat } from "@/fonts";
import { motion } from "framer-motion";

const BRAND_TEXT = "GRIFFITYSTUDIOS".split("");
const BOLD_CHAR_COUNT = 8;

// Single source of truth for the timeline.
const REVEAL_DELAY = 2;       // time letters have to breathe before we slide away
const SLIDE_DELAY = REVEAL_DELAY + 0.6;
const SLIDE_DURATION = 0.8;

export default function Loader() {
  const [mounted, setMounted] = useState(true);

  const prefersReducedMotion = useMemo(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) setMounted(false);
  }, [prefersReducedMotion]);

  if (!mounted) return null;

  return (
    <div className="fixed inset-0 z-[100] h-full w-full overflow-hidden">
      <motion.div
        className={`absolute inset-0 flex h-full w-full items-center justify-center ${montserrat.className} bg-[#020608]`}
        style={{ willChange: "transform" }}
        initial={{ y: 0 }}
        animate={{ y: "-100%" }}
        transition={{
          delay: SLIDE_DELAY,
          duration: SLIDE_DURATION,
          ease: [0.76, 0, 0.24, 1], // sharp curtain-lift easing
        }}
        onAnimationComplete={() => setMounted(false)}
      >
        <div className="relative">
          {/* Text just settles in — no scale-zoom anymore */}
          <div className="heading-h4 md:heading-h4 lg:heading-h5 relative z-10 flex font-semibold text-white">
            {BRAND_TEXT.map((char, i) => (
              <motion.span
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`${
                  i < BOLD_CHAR_COUNT ? "font-semibold" : "font-light"
                } inline-block`}
                transition={{
                  delay: 0.5 + (BRAND_TEXT.length - 1 - i) * 0.08,
                  duration: 0.5,
                  ease: "easeOut",
                }}
              >
                {char}
              </motion.span>
            ))}
          </div>

          {/* Wipe overlays kept as the entrance flourish over the letters */}
          <motion.div
            className="absolute inset-0 z-20 h-full w-[30%]"
            style={{
              background:
                "linear-gradient(90deg, rgba(2,6,8,0) 0%, rgba(2,6,8,0.8) 40%, rgba(2,6,8,0.8) 100%)",
              willChange: "transform, opacity",
            }}
            initial={{ x: "250%" }}
            animate={{ x: "-50%", opacity: 0 }}
            transition={{ delay: 0.7, duration: 1.3, ease: "easeInOut" }}
          />
          <motion.div
            className="absolute inset-0 z-20 h-full w-[10%]"
            style={{
              background:
                "linear-gradient(90deg, rgba(2,6,8,0) 0%, rgba(2,6,8,0.6) 40%, rgba(2,6,8,0.6) 100%)",
              willChange: "transform, opacity",
            }}
            initial={{ x: "1200%" }}
            animate={{ x: "-50%", opacity: 0 }}
            transition={{ delay: 0.7, duration: 1.3, ease: "easeInOut" }}
          />
        </div>
      </motion.div>
    </div>
  );
}