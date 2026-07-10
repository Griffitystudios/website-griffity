

/**
 * Sanity object names are camelCase (imagePair, textImage, posterGrid,
 * flowerShowcase) because GROQ/Studio don't allow hyphens in _type names.
 * The frontend ContentBlock union uses hyphenated `type` strings
 * ("image-pair", "text-image", "poster-grid", "flower-showcase").
 * This adapter is the single place that bridges the two.
 */

type ContentBlockType =
  | "heading"
  | "paragraph"
  | "image"
  | "image-pair"
  | "text-image"
  | "quote"
  | "gallery"
  | "poster-grid"
  | "flower-showcase";

type ContentBlock = {
  type: ContentBlockType;
  [key: string]: unknown;
};

const TYPE_MAP: Record<string, ContentBlock["type"]> = {
  heading: "heading",
  paragraph: "paragraph",
  image: "image",
  imagePair: "image-pair",
  textImage: "text-image",
  quote: "quote",
  gallery: "gallery",
  posterGrid: "poster-grid",
  flowerShowcase: "flower-showcase",
};

// Raw shape coming back from PROJECT_BY_SLUG_QUERY (lib/queries.ts).
type SanityBlock = { _type: string; [key: string]: unknown };

export function toContentBlocks(raw: SanityBlock[] | undefined | null): ContentBlock[] {
  if (!raw) return [];

  return raw
    .map((block) => {
      const type = TYPE_MAP[block._type];
      if (!type) return null; // unknown block type — skip rather than crash the page

      const { _type, ...rest } = block;
      return { type, ...rest } as ContentBlock;
    })
    .filter((b): b is ContentBlock => b !== null);
}

/**
 * Convenience wrapper for the whole detail-page fetch: maps the raw Sanity
 * document (from PROJECT_BY_SLUG_QUERY) into the Project shape your page
 * and BlockRenderer already expect.
 */
export function toProject(raw: any) {
  if (!raw) return null;
  return {
    ...raw,
    content: toContentBlocks(raw.content),
  };
}
