import "server-only";
import path from "node:path";
import { openSync, type Font } from "fontkit";

// Words in pictures are drawn as shapes, so they look the same on every computer and need no installed fonts.

export type Face = "bold" | "semibold" | "medium" | "regular" | "brandSemibold" | "brandLight";
const poppins = (weight: number) => ["latin", "latin-ext", "devanagari"].map((set) => `poppins-${set}-${weight}.ttf`);
const files: Record<Face, string[]> = { bold: poppins(700), semibold: poppins(600), medium: poppins(500), regular: poppins(400), brandSemibold: ["montserrat-latin-600.ttf"], brandLight: ["montserrat-latin-300.ttf"] };
const open = new Map<Face, Font[]>();
const fontsOf = (face: Face) => {
  let found = open.get(face);
  if (!found) open.set(face, (found = files[face].map((f) => openSync(path.join(process.cwd(), "app/fonts/pdf", f)))));
  return found;
};

/** One line of text: how wide it is, and its shapes with the baseline at 0,0. `spacing` is a part of the size, like -0.035. */
export function line(text: string, face: Face, size: number, spacing = 0) {
  const fonts = fontsOf(face);
  const runs: { font: Font; text: string }[] = [];
  for (const char of text) {
    const code = char.codePointAt(0)!;
    const last = runs[runs.length - 1];
    // Joiners and marks stay with the letters before them
    const font = last && (/[\u200c\u200d\s\p{M}]/u.test(char) && last.font.hasGlyphForCodePoint(code)) ? last.font : fonts.find((f) => f.hasGlyphForCodePoint(code));
    if (!font) continue; // for example an emoji
    if (last?.font === font) last.text += char;
    else runs.push({ font, text: char });
  }
  let x = 0;
  let shapes = "";
  for (const run of runs) {
    const k = size / run.font.unitsPerEm;
    const { glyphs, positions } = run.font.layout(run.text);
    glyphs.forEach((glyph, i) => {
      const p = positions[i];
      const d = glyph.path.toSVG();
      if (d) shapes += `<path transform="translate(${(x + p.xOffset * k).toFixed(2)} ${(-p.yOffset * k).toFixed(2)}) scale(${k.toFixed(5)} ${(-k).toFixed(5)})" d="${d}"/>`;
      x += p.xAdvance * k + (p.xAdvance ? spacing * size : 0);
    });
  }
  return { width: Math.max(0, x - spacing * size), shapes };
}

export type Block = { lines: string[]; size: number; height: number; width: number };

/** Breaks text into lines and makes it smaller until it fits. */
export function fit(text: string, face: Face, o: { width: number; height: number; size: number; leading: number; spacing?: number; least?: number }): Block {
  const words = text.trim().split(/\s+/).filter(Boolean);
  for (let size = o.size; ; size *= 0.94) {
    const lines: string[] = [];
    let widest = 0;
    for (const word of words) {
      const longer = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
      if (lines.length && line(longer, face, size, o.spacing).width <= o.width) lines[lines.length - 1] = longer;
      else lines.push(word);
    }
    for (const l of lines) widest = Math.max(widest, line(l, face, size, o.spacing).width);
    const height = lines.length * size * o.leading;
    if ((widest <= o.width && height <= o.height) || size < (o.least ?? 8)) return { lines, size, height, width: widest };
  }
}

/** Draws lines with the top of the first line at y, placed the way Figma and browsers do it. */
export function write(lines: string[], face: Face, o: { x: number; y: number; size: number; leading: number; colour: string; spacing?: number; middle?: boolean; opacity?: number }) {
  const font = fontsOf(face)[0];
  const up = font.ascent / font.unitsPerEm;
  const down = -font.descent / font.unitsPerEm;
  const first = o.y + ((o.leading - up - down) / 2 + up) * o.size;
  return `<g fill="${o.colour}"${o.opacity ? ` opacity="${o.opacity}"` : ""}>${lines.map((l, i) => {
    const { width, shapes } = line(l, face, o.size, o.spacing);
    return `<g transform="translate(${(o.x - (o.middle ? width / 2 : 0)).toFixed(2)} ${(first + i * o.leading * o.size).toFixed(2)})">${shapes}</g>`;
  }).join("")}</g>`;
}

/** The same lettering as in the header of the website */
export function wordmark(x: number, y: number, size: number, colour: string) {
  const first = line("GRIFFITY", "brandSemibold", size);
  return write(["GRIFFITY"], "brandSemibold", { x, y, size, leading: 1.5, colour }) + write(["STUDIOS"], "brandLight", { x: x + first.width, y, size, leading: 1.5, colour });
}
