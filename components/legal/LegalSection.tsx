"use client";
import React, { useRef, RefObject } from "react";
import { motion, useInView } from "framer-motion";
import type { LegalSectionData } from "@/config/legalPages.types";

interface LegalSectionFontSizes {
  pageSectionHeader: string;
  contentSectionHeader: string;
  body: string;
}

interface LegalSectionProps {
  section: LegalSectionData;
  index: number;
  forwardedRef: RefObject<HTMLElement | null>;
  fontSizes: LegalSectionFontSizes;
}

/**
 * LegalSection
 * One block of content: "SECTION 0X" label, heading, body copy.
 * Reveals on scroll using the same useInView + motion pattern as
 * the reference Services.tsx component, so it feels consistent
 * with the rest of the site.
 *
 * `fontSizes` is passed down from LegalPageLayout's FONT_SIZES constant.
 */
const LegalSection: React.FC<LegalSectionProps> = ({
  section,
  index,
  forwardedRef,
  fontSizes,
}) => {
  const localRef = useRef<HTMLElement>(null);
  const ref = forwardedRef || localRef;
  const isInView = useInView(ref, { once: true, margin: "-15% 0px" });
  const number = String(index + 1).padStart(2, "0");

  return (
    <section
      id={section.id}
      ref={ref}
      aria-labelledby={`${section.id}-heading`}
      className="scroll-mt-32 pb-12 sm:pb-14 md:pb-16"
    >
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      >
        <div className="flex items-center gap-3 mb-3">
          <span className="h-px w-6 bg-primary/70" aria-hidden="true" />
          <span
            style={{ fontSize: fontSizes.contentSectionHeader }}
            className="uppercase tracking-[0.15em] text-primary font-medium"
          >
            Section {number}
          </span>
        </div>

        <h3
          id={`${section.id}-heading`}
          style={{ fontSize: fontSizes.pageSectionHeader }}
          className="font-semibold text-white mb-4"
        >
          {section.heading}
        </h3>

        <div
          style={{ fontSize: fontSizes.body }}
          className="flex flex-col gap-4 text-white/50 font-light leading-relaxed max-w-[65ch]"
        >
          {section.content.map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>
      </motion.div>
    </section>
  );
};

export default LegalSection;