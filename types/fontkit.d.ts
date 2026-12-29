declare module "fontkit" {
  type Glyph = { advanceWidth: number; path: { toSVG(): string } };
  export type Font = {
    unitsPerEm: number;
    ascent: number;
    descent: number;
    hasGlyphForCodePoint(code: number): boolean;
    layout(text: string): { glyphs: Glyph[]; positions: { xAdvance: number; xOffset: number; yOffset: number }[] };
  };
  export function openSync(file: string): Font;
}
