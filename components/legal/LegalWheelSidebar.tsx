"use client";
import React, { useRef, useEffect, useCallback, useState } from "react";
import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
import type { LegalSectionData } from "@/config/legalPages.types";

/**
 * LegalWheelSidebar
 *
 * Mobile-only table of contents styled like a combination-lock dial /
 * the vertical date scrubber in the iOS Photos app: a fixed strip on
 * the right edge, numbers roll past vertically past a fixed center
 * line, and whichever one sits on that line is full opacity and
 * gold — everything else dims the further it drifts from center.
 * The active section's label slides in next to the dial and fades
 * away after a few seconds.
 *
 * Two-way sync with the page:
 *   - Drag the dial -> settles on an item -> calls onNavigate, which
 *     scrolls the main content to that section.
 *   - Scroll the page normally -> LegalPageLayout's scroll-spy updates
 *     `activeId` -> the dial spins itself to re-center that number.
 * A ref-based guard prevents those two directions from fighting.
 */

const ITEM_HEIGHT = 44; // px, height of each number slot
const VISIBLE_ITEMS = 5; // odd, so there's a true center row
const WHEEL_HEIGHT = ITEM_HEIGHT * VISIBLE_ITEMS;
const SCROLL_SETTLE_DELAY = 120; // ms of no scroll movement before we commit to the centered item
const LABEL_VISIBLE_DURATION = 8000; // ms the active label stays visible before fading out

interface LegalWheelSidebarProps {
  sections: LegalSectionData[];
  activeId: string | undefined;
  onNavigate: (id: string) => void;
}

interface WheelItemProps {
  section: LegalSectionData;
  index: number;
  containerRef: React.RefObject<HTMLDivElement | null>;
  isActive: boolean;
  onSelect: (id: string) => void;
}

/**
 * A single rolling number. Uses its own useScroll/useTransform bound to
 * the wheel's scroll container — the same useScroll + useTransform
 * pattern as Services.tsx — so its opacity fades smoothly with scroll
 * position, without extra React re-renders.
 */
const WheelItem: React.FC<WheelItemProps> = ({
  section,
  index,
  containerRef,
  isActive,
  onSelect,
}) => {
  const itemRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    container: containerRef,
    target: itemRef,
    offset: ["start end", "end start"],
  });

  // 0 = item is at the far edge of the container, 0.5 = dead center, 1 = other edge
  // Only opacity changes with position — no scale, so the number's
  // size stays constant and doesn't read as the font size shifting.
  const opacity = useTransform(scrollYProgress, [0, 0.5, 1], [0.3, 1, 0.3]);
  const number = String(index + 1).padStart(2, "0");

  return (
    <div
      ref={itemRef}
      className="snap-center flex items-center justify-center shrink-0"
      style={{ height: ITEM_HEIGHT }}
      onClick={() => onSelect(section.id)}
    >
      <motion.span
        style={{ opacity }}
        className={[
          "font-light tabular-nums text-sm tracking-widest select-none",
          isActive ? "text-primary" : "text-white/70",
        ].join(" ")}
      >
        {number}
      </motion.span>
    </div>
  );
};

const LegalWheelSidebar: React.FC<LegalWheelSidebarProps> = ({
  sections,
  activeId,
  onNavigate,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const settleTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // True while the wheel is being scrolled programmatically (to match
  // an externally-changed activeId) rather than by the user's own drag —
  // stops that programmatic scroll from re-triggering onNavigate.
  const isSyncingRef = useRef(false);

  const activeSection = sections.find((s) => s.id === activeId);
  const activeIndex = sections.findIndex((s) => s.id === activeId);

  // Label shows whenever the active section changes, then auto-fades
  // after LABEL_VISIBLE_DURATION. Timer resets on every change.
  const [showLabel, setShowLabel] = useState(true);
  useEffect(() => {
    setShowLabel(true);
    const timer = setTimeout(() => setShowLabel(false), LABEL_VISIBLE_DURATION);
    return () => clearTimeout(timer);
  }, [activeId]);

  const scrollItemToCenter = useCallback(
    (index: number, behavior: ScrollBehavior = "smooth") => {
      const container = containerRef.current;
      if (!container || index < 0) return;
      container.scrollTo({ top: index * ITEM_HEIGHT, behavior });
    },
    []
  );

  // Page scrolled normally -> re-center the dial on the new active section.
  useEffect(() => {
    if (activeIndex < 0) return;
    isSyncingRef.current = true;
    scrollItemToCenter(activeIndex);
    const clear = setTimeout(() => {
      isSyncingRef.current = false;
    }, 450);
    return () => clearTimeout(clear);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId]);

  // Set initial position on mount without animating in from the top.
  useEffect(() => {
    if (activeIndex >= 0) scrollItemToCenter(activeIndex, "auto");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Dial dragged by the user -> once it settles, tell the page to
  // navigate to whichever section landed in the center.
  const handleScroll = useCallback(() => {
    if (settleTimeoutRef.current) clearTimeout(settleTimeoutRef.current);
    settleTimeoutRef.current = setTimeout(() => {
      if (isSyncingRef.current) return;
      const container = containerRef.current;
      if (!container) return;
      const index = Math.round(container.scrollTop / ITEM_HEIGHT);
      const clamped = Math.min(Math.max(index, 0), sections.length - 1);
      const section = sections[clamped];
      if (section && section.id !== activeId) {
        onNavigate(section.id);
      }
    }, SCROLL_SETTLE_DELAY);
  }, [sections, activeId, onNavigate]);

  const paddingBlock = (WHEEL_HEIGHT - ITEM_HEIGHT) / 2;

  return (
    <div
      className="lg:hidden fixed right-1 top-1/2 -translate-y-1/2 z-40 flex items-center"
      style={{ height: WHEEL_HEIGHT }}
    >
      {/* Active section label — slides in next to the dial, auto-fades after 8s */}
      <AnimatePresence mode="wait">
        {activeSection && showLabel && (
          <motion.span
            key={activeSection.id}
            initial={{ opacity: 0, x: 6 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 6 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="mr-3 whitespace-nowrap uppercase tracking-wider text-[10px] text-primary/90"
          >
            {activeSection.navLabel}
          </motion.span>
        )}
      </AnimatePresence>

      <div className="relative flex items-center">
        {/* Center marker — a single line that grows in each time the
            active section changes. Nothing else on the dial scales. */}
        <motion.span
          key={activeId}
          initial={{ scaleX: 0.35 }}
          animate={{ scaleX: 1 }}
          transition={{ type: "spring", stiffness: 320, damping: 22 }}
          className="pointer-events-none absolute -left-2 top-1/2 -translate-y-1/2 w-2 h-px bg-primary/70 origin-left"
          aria-hidden="true"
        />

        <div
          ref={containerRef}
          onScroll={handleScroll}
          role="listbox"
          aria-label="Jump to section"
          className="wheel-scroll overflow-y-scroll snap-y snap-mandatory w-9"
          style={{
            height: WHEEL_HEIGHT,
            paddingBlock,
            scrollbarWidth: "none",
            msOverflowStyle: "none",
          }}
        >
          {sections.map((section, index) => (
            <WheelItem
              key={section.id}
              section={section}
              index={index}
              containerRef={containerRef}
              isActive={section.id === activeId}
              onSelect={onNavigate}
            />
          ))}
        </div>
      </div>

      {/* Scoped scrollbar hiding for WebKit browsers — scrollbar-width
          and -ms-overflow-style above cover Firefox/older Edge, this
          covers Chrome/Safari/iOS. Kept local so it doesn't leak into
          the rest of your stylesheet. */}
      <style jsx>{`
        .wheel-scroll::-webkit-scrollbar {
          display: none;
          width: 0;
          height: 0;
        }
      `}</style>
    </div>
  );
};

export default LegalWheelSidebar;