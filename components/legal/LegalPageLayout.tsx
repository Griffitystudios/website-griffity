"use client";
import React, {
  useEffect,
  useRef,
  useState,
  useCallback,
  RefObject,
} from "react";
import { motion } from "framer-motion";
import type { LegalPageData } from "@/config/legalPages.types";
import LegalSidebar from "./LegalSidebar";
import LegalWheelSidebar from "./LegalWheelSidebar";
import LegalSection from "./LegalSection";

/**
 * Figma desktop sizes -> responsive clamp() values, kept local to this
 * component and passed down to LegalSidebar / LegalSection as props.
 *
 *   title                 -> 110px  ("Privacy Policy.")
 *   pageSectionHeader      -> 25px  (e.g. "Acceptance of Terms")
 *   sidebarAndMeta         -> 28px  (sidebar nav items + "Last Updated")
 *   contentSectionHeader   -> 16px  (the small "SECTION 01" label)
 *   body                   -> 20px  (paragraph copy)
 *
 * clamp(min, preferred, max) => never smaller than `min`, never bigger
 * than the Figma spec (`max`), scales fluidly in between. Edit the
 * numbers below if you'd rather wire these into Tailwind's theme
 * instead.
 */
const FONT_SIZES = {
  title: "clamp(2.75rem, 5rem + 4vw, 6.875rem)",
  pageSectionHeader: "clamp(1.125rem, 1rem + 0.6vw, 1.5625rem)",
  sidebarAndMeta: "clamp(0.875rem, 0.75rem + 0.6vw, 1.75rem)",
  contentSectionHeader: "clamp(0.75rem, 0.7rem + 0.2vw, 1rem)",
  body: "clamp(0.9375rem, 0.85rem + 0.4vw, 1.25rem)",
} as const;

interface LegalPageLayoutProps {
  page: LegalPageData;
}

/**
 * LegalPageLayout
 *
 * Reusable page shell for every legal document (Privacy Policy,
 * Terms of Service, Cookie Policy, and any future one). Feed it a
 * page object from config/legalPages.ts and it renders the whole
 * thing — title, sidebar, scroll-spy, numbered sections.
 *
 * Usage:
 *   import { legalPages } from "@/config/legalPages";
 *   <LegalPageLayout page={legalPages["privacy-policy"]} />
 *
 * Title accent: the last word of `page.title` is rendered in the
 * accent color (text-primary), matching "Privacy [Policy.]" in the
 * Figma file. Works the same way for "Terms of [Service.]" and
 * "Cookie [Policy.]".
 */
const LegalPageLayout: React.FC<LegalPageLayoutProps> = ({ page }) => {
  const { eyebrow, title, lastUpdated, sections } = page;
  const [activeId, setActiveId] = useState<string | undefined>(
    sections[0]?.id
  );
  const sectionRefs = useRef<Record<string, RefObject<HTMLElement | null>>>(
    {}
  );
  const observerRef = useRef<IntersectionObserver | null>(null);

  const titleWords = title.trim().split(" ");
  const titleLead = titleWords.slice(0, -1).join(" ");
  const titleAccent = titleWords[titleWords.length - 1];

  const scrollToSection = useCallback((id: string) => {
    const el = sectionRefs.current[id]?.current;
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  // Scroll-spy: whichever section is most visible becomes "active"
  // in the sidebar. Mirrors the useInView pattern from Services.tsx,
  // but needs a live IntersectionObserver since multiple sections
  // are on screen at once and we only want the closest one lit up.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visible[0]) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-20% 0px -55% 0px", threshold: [0, 0.25, 0.5, 1] }
    );

    observerRef.current = observer;

    Object.values(sectionRefs.current).forEach((ref) => {
      if (ref.current) observer.observe(ref.current);
    });

    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sections]);

  return (
    <div className="min-h-screen bg-body text-white">
      <div className="max-w-screen-3xl mt-40 mx-auto w-full px-4 sm:px-6 md:px-8 lg:px-12 xl:px-14 pr-16 sm:pr-20 lg:pr-12 xl:pr-14 py-16 sm:py-20 md:py-24">
        {/* ---------- Header ---------- */}
        <header className="mb-16 sm:mb-20 md:mb-24">
          <div className="flex items-center gap-3 mb-6">
            <span className="h-px w-8 bg-primary/70" aria-hidden="true" />
            <span
              style={{ fontSize: FONT_SIZES.contentSectionHeader }}
              className="uppercase tracking-[0.2em] text-primary font-medium"
            >
              [{eyebrow}]
            </span>
          </div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            style={{ fontSize: FONT_SIZES.title, lineHeight: 0.95 }}
            className="font-bold tracking-tight"
          >
            {titleLead && <span className="text-white">{titleLead} </span>}
            <span className="text-primary">{titleAccent}</span>
          </motion.h1>

          <p
            style={{ fontSize: FONT_SIZES.sidebarAndMeta }}
            className="mt-6 text-white/40 font-light uppercase tracking-wide"
          >
            Last Updated: {lastUpdated}
          </p>

          <div className="mt-10 h-px w-full bg-white/15" aria-hidden="true" />
        </header>

        {/* ---------- Mobile TOC (combination-lock dial, fixed to right edge) ---------- */}
        <LegalWheelSidebar
          sections={sections}
          activeId={activeId}
          onNavigate={scrollToSection}
        />

        {/* ---------- Body: sidebar + content ---------- */}
        <div className="flex flex-col lg:flex-row gap-12 lg:gap-20">
          <aside className="hidden lg:block lg:w-64 xl:w-72 shrink-0">
            <div className="sticky top-24">
              <LegalSidebar
                sections={sections}
                activeId={activeId}
                onNavigate={scrollToSection}
                fontSize={FONT_SIZES.sidebarAndMeta}
              />
            </div>
          </aside>

          <main className="flex-1 min-w-0">
            {sections.map((section, index) => {
              if (!sectionRefs.current[section.id]) {
                sectionRefs.current[section.id] =
                  React.createRef<HTMLElement>();
              }
              return (
                <LegalSection
                  key={section.id}
                  section={section}
                  index={index}
                  forwardedRef={sectionRefs.current[section.id]}
                  fontSizes={{
                    pageSectionHeader: FONT_SIZES.pageSectionHeader,
                    contentSectionHeader: FONT_SIZES.contentSectionHeader,
                    body: FONT_SIZES.body,
                  }}
                />
              );
            })}
          </main>
        </div>
      </div>
    </div>
  );
};

export default LegalPageLayout;