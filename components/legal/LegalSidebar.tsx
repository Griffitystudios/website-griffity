"use client";
import React from "react";
import type { LegalSectionData } from "@/config/legalPages.types";

interface LegalSidebarProps {
  sections: LegalSectionData[];
  activeId: string | undefined;
  onNavigate: (id: string) => void;
  fontSize: string;
}

/**
 * LegalSidebar
 * Desktop-only numbered list ("01. ACCEPTANCE / 02. SERVICES / ...").
 * `activeId` is driven by the IntersectionObserver scroll-spy in
 * LegalPageLayout, so the currently-visible section lights up.
 * `fontSize` is passed down from LegalPageLayout's FONT_SIZES constant.
 *
 * Mobile has its own dedicated component, LegalWheelSidebar.
 */
const LegalSidebar: React.FC<LegalSidebarProps> = ({
  sections,
  activeId,
  onNavigate,
  fontSize,
}) => {
  return (
    <nav aria-label="Legal document sections" className="flex flex-col gap-3">
      {sections.map((section, index) => {
        const isActive = section.id === activeId;
        const number = String(index + 1).padStart(2, "0");

        return (
          <button
            key={section.id}
            type="button"
            onClick={() => onNavigate(section.id)}
            style={{ fontSize }}
            className={[
              "text-left uppercase tracking-wide transition-colors duration-300",
              "leading-tight font-normal",
              isActive ? "text-primary" : "text-white/40 hover:text-white/70",
            ].join(" ")}
          >
            {number}. {section.navLabel}
          </button>
        );
      })}
    </nav>
  );
};

export default LegalSidebar;