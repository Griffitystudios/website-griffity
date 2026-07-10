/**
 * config/legalPages.types.ts
 * Shared shape for every legal page's content.
 */

export interface LegalSectionData {
  /** Used for the anchor id + scroll-spy tracking. Must be unique per page. */
  id: string;
  /** Short label shown in the sidebar. */
  navLabel: string;
  /** Full heading shown above the paragraph(s). */
  heading: string;
  /** One or more paragraphs rendered under the heading. */
  content: string[];
}

export interface LegalPageData {
  slug: string;
  /** Small label above the title, e.g. "Legal Governance". */
  eyebrow: string;
  /** Full page title, e.g. "Privacy Policy." — last word gets the accent color. */
  title: string;
  /** Human-readable date string, e.g. "October 24, 2024". */
  lastUpdated: string;
  sections: LegalSectionData[];
}

export type LegalPagesConfig = Record<string, LegalPageData>;