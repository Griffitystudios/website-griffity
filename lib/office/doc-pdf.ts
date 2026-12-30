import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { parseDocument } from "htmlparser2";
import PDFDocument from "pdfkit";
import sharp from "sharp";
import { getAwards } from "@/lib/content";
import { dateLine, npDigits, type DateStyle } from "@/lib/nepali";
import { enough, factRows, plainText, result, words, type Body, type Kind } from "./doc-words";
import { addFonts, dir, drawAwards, drawCode, ink, laurel, script } from "./pdf";
import { getSetting } from "./settings";

// Letters, minutes and board papers on the letterhead from Figma ("Big g"). Everything the editor can make is drawn here.
// A4 in points, the same numbers as in Figma.

type Signature = { user: number; day: string; picture: Buffer; width: number; height: number };
export type DocPaper = { kind: Kind; title: string; day: string; style: DateStyle; html: string; body: Body; number: string; version: number; /** Behind the QR code. Empty for a draft. */ link: string; cancelled: string | null; signs: Signature[]; /** Where a picture in the text is kept */ file: (src: string) => string | null; /** Only the letterhead */ blank?: boolean };

const soft = "#5b6b74", brown = "#8a5e10", hair = "#cfd6da", gold = "#dba039", red = "#c62828";
const M = 56;

// ----- Text with styles -----

type Look = { /** Titles */ heavy?: boolean; bold?: boolean; mid?: boolean; italic?: boolean; under?: boolean; strike?: boolean; color?: string; back?: string; size?: number; link?: string; shift?: "sub" | "sup" };
type Span = Look & { text: string };
type Piece = Span & { font: string; w: number };
type Side = "left" | "center" | "right" | "justify";
/** One line, picture or table row. `draw` puts it on the page; tall rows can be cut. */
type Item = { h: number; draw: (x: number, y: number) => void; /** Space after it, left out at the end of a page */ gap?: number; /** Stays with what comes next */ keep?: boolean; brk?: boolean; cut?: (space: number) => [Item, Item] | null };

type Node = { type: string; name?: string; data?: string; attribs?: Record<string, string>; children?: Node[] };
const styleOf = (n: Node) => Object.fromEntries((n.attribs?.style ?? "").split(";").map((p) => p.split(":")).filter((p) => p.length === 2).map(([k, v]) => [k.trim(), v.trim()])) as Record<string, string>;
const hex = (value?: string) => {
  if (!value) return undefined;
  if (/^#[0-9a-f]{3}$/i.test(value)) return `#${[...value.slice(1)].map((c) => c + c).join("")}`;
  if (/^#[0-9a-f]{6}/i.test(value)) return value.slice(0, 7);
  const m = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/.exec(value);
  return m ? `#${m.slice(1, 4).map((v) => Math.min(255, Number(v)).toString(16).padStart(2, "0")).join("")}` : undefined;
};
const points = (value?: string) => { const m = /^([\d.]+)(px|pt)$/.exec(value ?? ""); return m ? Math.min(48, Math.max(5, Number(m[1]) * (m[2] === "px" ? 0.75 : 1))) : undefined; };

/** Pictures have to be read before drawing starts, because drawing cannot wait */
async function pictures(htmls: string[], file: DocPaper["file"]) {
  const found = new Map<string, { data: Buffer; w: number; h: number } | null>();
  for (const src of htmls.flatMap((h) => [...h.matchAll(/<img[^>]*src="([^"]+)"/g)].map((m) => m[1]))) {
    if (found.has(src)) continue;
    const at = file(src);
    try {
      const { data, info } = await sharp(await readFile(at!), { limitInputPixels: 80_000_000 }).rotate().resize(1600, 1600, { fit: "inside", withoutEnlargement: true }).flatten({ background: "#fff" }).jpeg({ quality: 86 }).toBuffer({ resolveWithObject: true });
      found.set(src, { data, w: info.width, h: info.height });
    } catch { found.set(src, null); }
  }
  return found;
}

export async function docPdf(d: DocPaper): Promise<Buffer> {
  const paper = getSetting("paper"), head = getSetting("letterhead"), t = words(d.body.np), b = d.body;
  const awards = head.awards ? await getAwards() : [];
  const num = (v: string | number) => (b.np ? npDigits(v) : String(v));
  const when = (day: string, withDay = false) => (day ? dateLine(day, withDay ? d.style : (d.style.split("+")[0] as DateStyle)) : "");
  /** Both calendars, one under the other */
  const broken = (date: string) => date.replace(/ \((?=[^(]*\)$)/, "\n(");
  const land = d.kind === "letter" && b.look === "wide";
  const doc = new PDFDocument({ size: "A4", layout: land ? "landscape" : "portrait", margin: 0, bufferPages: true, font: path.join(dir, "poppins-latin-400.ttf"), info: { Title: d.title || paper.name, Author: paper.name } });
  addFonts(doc);
  for (const s of ["latin", "latin-ext", "devanagari"]) for (const w of [400, 600]) doc.registerFont(`${s}-${w}-italic`, path.join(dir, `poppins-${s}-${w}-italic.ttf`));
  for (const w of [400, 600]) doc.registerFont(`digits-${w}-italic`, path.join(dir, `mukta-digits-${w}.ttf`));
  const parts: Buffer[] = [];
  // Papers with a big title, and certificates in landscape
  const big = d.kind === "letter" && b.look !== "", full = land ? 560 : 483, right = land ? 786 : M + 483, foot = land ? 512 : 744, bottom = foot - 18, base = land ? 11 : 9.5;
  const ready = new Promise<Buffer>((ok, fail) => { doc.on("data", (c: Buffer) => parts.push(c)); doc.on("end", () => ok(Buffer.concat(parts))); doc.on("error", fail); });
  const images = await pictures([d.html, ...b.topics.flatMap((x) => [x.talk, x.decided]), ...b.decisions.map((x) => x.text)], d.file);

  // ----- Measuring and drawing text -----
  const width = (font: string, size: number, text: string) => doc.font(font).fontSize(size).widthOfString(text);
  function pieces(s: Span, size: number): Piece[] {
    const out: Piece[] = [];
    const weight = s.heavy ? 700 : s.bold ? 600 : s.mid && !s.italic ? 500 : 400;
    for (const c of s.text.replace(/\p{Extended_Pictographic}(?<![\u0023\u002a\u0030-\u0039\u00a9\u00ae\u2122])|\ufe0f/gu, "")) {
      const font = `${script(c)}-${weight}${s.italic ? "-italic" : ""}`;
      const last = out.at(-1);
      if (last && last.font === font) last.text += c; else out.push({ ...s, text: c, font, size, w: 0 });
    }
    for (const p of out) p.w = width(p.font, p.size!, p.text);
    return out;
  }
  const line = (row: Piece[], w: number, side: Side, high: number, last: boolean, base: number): Item => {
    while (row.length && !row.at(-1)!.text.trim() && !row.at(-1)!.back) row.pop();
    const size = Math.max(base * 0.6, ...row.map((p) => p.size!));
    const total = row.reduce((s, p) => s + p.w, 0), h = Math.max(size, row.length ? 0 : base) * high;
    const gaps = row.filter((p) => p.text === " ").length, extra = side === "justify" && !last && gaps ? (w - total) / gaps : 0;
    return { h, draw: (x, y) => {
      let at = x + (side === "right" ? w - total : side === "center" ? (w - total) / 2 : 0);
      const level = y + ((high - 1.4) / 2 + 1.05) * size;
      for (const p of row) {
        const pw = p.w + (p.text === " " ? extra : 0), s = p.shift ? p.size! * 0.65 : p.size!, up = p.shift === "sup" ? p.size! * 0.36 : p.shift === "sub" ? -p.size! * 0.14 : 0;
        if (p.back) doc.rect(at, level - p.size! * 0.98, pw, p.size! * 1.32).fill(p.back);
        doc.font(p.font).fontSize(s).fillColor(p.color ?? (p.link ? brown : ink)).text(p.text, at, level - up, { lineBreak: false, baseline: "alphabetic" });
        if (p.under || p.link) doc.moveTo(at, level + s * 0.14).lineTo(at + pw, level + s * 0.14).lineWidth(Math.max(0.5, s * 0.05)).strokeColor(p.color ?? (p.link ? brown : ink)).stroke();
        if (p.strike) doc.moveTo(at, level - s * 0.3).lineTo(at + pw, level - s * 0.3).lineWidth(Math.max(0.5, s * 0.05)).strokeColor(p.color ?? ink).stroke();
        if (p.link) doc.link(at, level - s, pw, s * 1.3, p.link);
        at += pw;
      }
    } };
  };
  /** Lines of one paragraph */
  function lay(spans: Span[], w: number, o: { size: number; high?: number; side?: Side; look?: Look }): Item[] {
    const out: Item[] = [], high = o.high ?? 1.65, side = o.side ?? "left";
    let row: Piece[] = [], used = 0;
    const flush = (last = false) => { out.push(line(row, w, side, high, last, o.size)); row = []; used = 0; };
    // A word can change its look in the middle, so words are put together first
    let word: Piece[] = [];
    const place = () => {
      const long = word.reduce((s, p) => s + p.w, 0);
      if (used && used + long > w + 0.01) flush();
      if (long > w) for (const p of word) for (const c of [...new Intl.Segmenter("ne", { granularity: "grapheme" }).segment(p.text)].map((g) => g.segment)) { const cw = width(p.font, p.size!, c); if (used + cw > w && used) flush(); const last = row.at(-1); if (last && last.font === p.font && last.text !== " " && last.size === p.size) { last.text += c; last.w += cw; } else row.push({ ...p, text: c, w: cw }); used += cw; }
      else { row.push(...word); used += long; }
      word = [];
    };
    for (const s of spans) {
      const look = { ...o.look, ...s }, size = (s.size ?? o.size) * 1;
      for (const part of s.text.split(/(\n| )/)) {
        if (part === "\n") { place(); flush(true); }
        else if (part === " ") { place(); if (used) { const [p] = pieces({ ...look, text: " " }, size); if (p) { row.push(p); used += p.w; } } }
        else if (part) word.push(...pieces({ ...look, text: part }, size).map((p) => (p.shift ? { ...p, w: p.w * 0.65 } : p)));
      }
    }
    place();
    if (row.length || !out.length || spans.at(-1)?.text.endsWith("\n")) flush(true); else if (out.length) { /* ended with a full line */ }
    return out;
  }

  // ----- The text from the editor -----
  const inline = (nodes: Node[] = [], look: Look = {}): Span[] => nodes.flatMap((n): Span[] => {
    if (n.type === "text") return [{ ...look, text: (n.data ?? "").replace(/[\r\n\t\u00a0]/g, " ").replace(/[\u200b\ufeff]/g, "") }];
    const s = styleOf(n), own: Look = { ...look };
    const name = n.name ?? "";
    if (name === "br") return [{ ...look, text: "\n" }];
    if (name === "strong" || name === "b") own.bold = true;
    if (name === "em" || name === "i") own.italic = true;
    if (name === "u") own.under = true;
    if (name === "s") own.strike = true;
    if (name === "sub" || name === "sup") own.shift = name;
    if (name === "a" && n.attribs?.href) own.link = n.attribs.href;
    if (name === "mark") own.back = hex(s["background-color"] ?? n.attribs?.["data-color"]) ?? "#fdf0c4";
    if (s.color) own.color = hex(s.color) ?? own.color;
    if (s["background-color"] && name !== "mark") own.back = hex(s["background-color"]);
    if (s["font-size"]) own.size = points(s["font-size"]) ?? own.size;
    return inline(n.children, own);
  });
  const isBlock = (n: Node) => n.type !== "text" && /^(p|h[1-4]|ul|ol|blockquote|hr|img|table|div|li)$/.test(n.name ?? "");
  const shiftAll = (items: Item[], by: number, more?: (x: number, y: number, h: number) => void): Item[] => items.map((i): Item => ({ ...i, draw: (x, y) => { more?.(x, y, i.h + (i.gap ?? 0)); i.draw(x + by, y); }, cut: i.cut && ((space) => { const c = i.cut!(space); return c && [shiftAll([c[0]], by, more)[0], shiftAll([c[1]], by, more)[0]]; }) }));
  function blocks(nodes: Node[] = [], w: number, size: number): Item[] {
    const out: Item[] = [];
    const space = (gap: number) => { const last = out.at(-1); if (last && !last.brk) last.gap = Math.max(last.gap ?? 0, gap); };
    let loose: Node[] = [];
    const text = (list: Node[], o: { size: number; look?: Look; side?: Side; high?: number }) => out.push(...lay(inline(list), w, o));
    const settle = () => { if (loose.some((n) => n.type !== "text" || n.data?.trim())) { text(loose, { size }); space(size * 0.7); } loose = []; };
    for (const n of nodes) {
      if (!isBlock(n)) { loose.push(n); continue; }
      settle();
      const side = (styleOf(n)["text-align"] as Side) || "left";
      const name = n.name!;
      if (name === "p") { text(n.children ?? [], { size, side }); space(size * 0.7); }
      else if (/^h[1-4]$/.test(name)) {
        const big = size * [2.2, 1.6, 1.3, 1.1][Number(name[1]) - 1];
        const last = out.at(-1); if (last && !last.brk) last.gap = (last.gap ?? 0) + big * 0.45;
        const from = out.length; text(n.children ?? [], { size: big, side, look: { bold: true }, high: 1.35 });
        for (const i of out.slice(from)) i.keep = true;
        space(size * 0.45);
      } else if (name === "ul" || name === "ol") {
        const tasks = n.attribs?.["data-type"] === "taskList", by = name === "ol" ? size * (big ? 3.3 : 2.1) : size * 1.7;
        let count = Number(n.attribs?.start) || 1;
        for (const li of (n.children ?? []).filter((c) => c.name === "li")) {
          const inner = shiftAll(blocks(li.children, w - by, size), by);
          if (!inner.length) inner.push({ h: size * 1.65, draw: () => {} });
          // The name of a clause never stays alone at the end of a page, and its number is as heavy as the name
          const named = name === "ol" && li.children?.[0]?.name === "p" && li.children[0].children?.[0]?.name === "strong";
          if (named && inner.length > 1) inner[0].keep = true;
          const mark = name === "ol" ? `${num(count++)}.` : "•", first = inner[0], draw = first.draw, ticked = li.attribs?.["data-checked"] === "true";
          first.draw = (x, y) => {
            if (tasks) { const s = size * 0.82, top = y + (first.h - s) / 2; doc.roundedRect(x, top, s, s, 1.5).lineWidth(0.8).strokeColor(ticked ? brown : soft).stroke(); if (ticked) doc.moveTo(x + s * 0.22, top + s * 0.52).lineTo(x + s * 0.43, top + s * 0.74).lineTo(x + s * 0.8, top + s * 0.28).lineWidth(1.2).strokeColor(brown).stroke(); }
            else line(pieces({ text: mark, bold: named, color: name === "ol" ? ink : brown }, size), by, "left", first.h / size, true, size).draw(x + (name === "ol" ? 0 : size * 0.3), y);
            draw(x, y);
          };
          inner.at(-1)!.gap = size * (named ? 0.95 : 0.3);
          out.push(...inner);
        }
        space(size * 0.7);
      } else if (name === "blockquote") {
        const inner = blocks(n.children, w - 16, size), last = inner.at(-1);
        if (last) last.gap = 0;
        out.push(...shiftAll(inner, 16, (x, y, h) => doc.rect(x, y, 2, h).fill(gold))); space(size * 0.9);
      } else if (name === "hr") { space(size * 0.8); out.push({ h: 1, draw: (x, y) => doc.moveTo(x, y).lineTo(x + w, y).lineWidth(land ? 1 : 0.75).strokeColor(land ? ink : hair).stroke() }); space(size * 1.2); }
      else if (name === "div") { if (n.attribs?.["data-type"] === "page-break") out.push({ h: 0, draw: () => {}, brk: true }); else out.push(...blocks(n.children, w, size)); }
      else if (name === "img") {
        const p = images.get(n.attribs?.src ?? "");
        if (p) {
          const share = { small: 0.33, medium: 0.6, full: 1 }[n.attribs?.["data-size"] ?? "full"] ?? 1;
          let iw = Math.min(w * share, share === 1 ? Math.max(p.w * 0.75, Math.min(w, p.w)) : w * share), ih = (iw * p.h) / p.w;
          if (ih > 520) { ih = 520; iw = (ih * p.w) / p.h; }
          const place = n.attribs?.["data-place"], x0 = place === "right" ? w - iw : place === "center" ? (w - iw) / 2 : 0;
          out.push({ h: ih, draw: (x, y) => doc.image(p.data, x + x0, y, { width: iw, height: ih }) }); space(size * 0.9);
        }
      } else if (name === "table") { out.push(...table(n, w, size)); space(size * 1.1); }
    }
    settle();
    const last = out.at(-1);
    if (last) last.gap = Math.min(last.gap ?? 0, size * 0.7);
    return out;
  }
  /** Stacks items in a column. What does not fit comes back as the rest. */
  const stack = (items: Item[], x: number, y: number, space = Infinity, draw = true): Item[] => {
    let used = 0;
    for (let i = 0; i < items.length; i++) {
      if (items[i].brk) continue;
      if (used + items[i].h > space + 0.01) { const c = items[i].cut?.(space - used); if (c) { if (draw) c[0].draw(x, y + used); return [c[1], ...items.slice(i + 1)]; } return items.slice(i); }
      if (draw) items[i].draw(x, y + used);
      used += items[i].h + (i < items.length - 1 ? (items[i].gap ?? 0) : 0);
    }
    return [];
  };
  const tall = (items: Item[]) => items.reduce((s, i, n) => s + (i.brk ? 0 : i.h + (n < items.length - 1 ? (i.gap ?? 0) : 0)), 0);
  type Cell = { items: Item[]; x: number; w: number; back?: string };
  /** A row of columns. Too tall for the page: it goes on on the next one. */
  const rowOf = (cells: Cell[], o: { pad: number; least?: number; rule?: [string, number]; /** How long the line is */ long?: number; grid?: number }): Item => {
    const h = Math.max(o.least ?? 0, ...cells.map((c) => tall(c.items) + o.pad * 2));
    return {
      h,
      draw: (x, y) => {
        for (const c of cells) { if (c.back) doc.rect(x + c.x - (o.grid ?? 0), y, c.w + (o.grid ?? 0) * 2, h).fill(c.back); }
        if (o.grid !== undefined) for (const c of cells) doc.rect(x + c.x - o.grid, y, c.w + o.grid * 2, h).lineWidth(0.6).strokeColor(hair).stroke();
        if (o.rule) doc.moveTo(x, y).lineTo(x + (o.long ?? full), y).lineWidth(o.rule[1]).strokeColor(o.rule[0]).stroke();
        for (const c of cells) stack(c.items, x + c.x, y + o.pad);
      },
      cut: (space) => {
        if (space < 60) return null;
        const inside = space - o.pad * 2, rest = cells.map((c) => ({ ...c, items: stack(c.items, 0, 0, inside, false) }));
        if (rest.every((r, i) => r.items.length === cells[i].items.length)) return null;
        const now = cells.map((c, i) => { const left = rest[i].items; const n = c.items.length - left.length; return { ...c, items: c.items.slice(0, n) }; });
        return [rowOf(now, o), rowOf(rest, o)];
      },
    };
  };
  function table(n: Node, w: number, size: number): Item[] {
    const trs: Node[] = []; const look = (x: Node) => { if (x.name === "tr") trs.push(x); else x.children?.forEach(look); }; look(n);
    // Where each cell stands, with cells that go over more columns or rows
    const grid: { cell: Node; col: number; row: number; cols: number; rows: number }[] = [], taken = new Set<string>();
    let columns = 0;
    trs.forEach((tr, r) => { let c = 0; for (const cell of (tr.children ?? []).filter((x) => x.name === "td" || x.name === "th")) { while (taken.has(`${r}:${c}`)) c++; const cols = Math.min(20, Number(cell.attribs?.colspan) || 1), rows = Math.min(trs.length - r, Number(cell.attribs?.rowspan) || 1); for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) taken.add(`${r + i}:${c + j}`); grid.push({ cell, col: c, row: r, cols, rows }); c += cols; columns = Math.max(columns, c); } });
    if (!columns) return [];
    const wish: number[] = Array(columns).fill(0);
    for (const g of grid) (g.cell.attribs?.colwidth ?? "").split(",").map(Number).forEach((v, i) => { if (v > 0 && g.col + i < columns) wish[g.col + i] = v; });
    const known = wish.filter(Boolean), usual = known.length ? known.reduce((a, c) => a + c, 0) / known.length : 1, sum = wish.reduce((s, v) => s + (v || usual), 0);
    const ws = wish.map((v) => ((v || usual) / sum) * w), xs = ws.map((_, i) => ws.slice(0, i).reduce((s, v) => s + v, 0));
    const pad = 5, small = Math.min(size, 9.5);
    if (big && made0(grid)) return open(grid, trs.length, xs, ws, small);
    const made = grid.map((g) => ({ ...g, x: xs[g.col], w: ws.slice(g.col, g.col + g.cols).reduce((s, v) => s + v, 0), back: hex(styleOf(g.cell)["background-color"]) ?? (g.cell.name === "th" ? "#f3f5f7" : undefined), items: (() => { const list = g.cell.name === "th" ? bold(g.cell.children) : g.cell.children; const items = blocks(list, ws.slice(g.col, g.col + g.cols).reduce((s, v) => s + v, 0) - pad * 2, small); const l = items.at(-1); if (l) l.gap = 0; return items; })() }));
    if (made.every((m) => m.rows === 1)) return trs.map((_, r) => rowOf(made.filter((m) => m.row === r).map((m) => ({ items: m.items, x: m.x + pad, w: m.w - pad * 2, back: m.back })), { pad, least: small * 1.65 + pad * 2, grid: pad }));
    // Joined rows are drawn together, as one piece
    const hs = trs.map((_, r) => Math.max(small * 1.65 + pad * 2, ...made.filter((m) => m.row === r && m.rows === 1).map((m) => tall(m.items) + pad * 2)));
    for (const m of made.filter((x) => x.rows > 1)) { const has = hs.slice(m.row, m.row + m.rows).reduce((s, v) => s + v, 0), needs = tall(m.items) + pad * 2; if (needs > has) hs[m.row + m.rows - 1] += needs - has; }
    const groups: number[][] = []; let end = -1;
    trs.forEach((_, r) => { if (r > end) { groups.push([]); end = r; } groups.at(-1)!.push(r); for (const m of made) if (m.row === r) end = Math.max(end, r + m.rows - 1); });
    return groups.map((rows): Item => ({ h: rows.reduce((s, r) => s + hs[r], 0), draw: (x, y) => { for (const m of made.filter((c) => rows.includes(c.row))) { const top = y + rows.filter((r) => r < m.row).reduce((s, r) => s + hs[r], 0), h = hs.slice(m.row, m.row + m.rows).reduce((s, v) => s + v, 0); if (m.back) doc.rect(x + m.x, top, m.w, h).fill(m.back); doc.rect(x + m.x, top, m.w, h).lineWidth(0.6).strokeColor(hair).stroke(); stack(m.items, x + m.x + pad, top + pad); } } }));
  }
  /** On papers with a big title: only lines between the rows, and small brown names above them, as in Figma */
  type Place = { cell: Node; col: number; row: number; cols: number; rows: number };
  const made0 = (grid: Place[]) => grid.every((g) => g.rows === 1);
  function open(grid: Place[], rows: number, xs: number[], ws: number[], size: number): Item[] {
    const said = (n: Node): string => (n.type === "text" ? (n.data ?? "") : (n.children ?? []).map(said).join(" ")), heavy = (n: Node): boolean => n.name === "strong" || Boolean(n.children?.length === 1 && heavy(n.children[0]));
    const isHead = (r: number) => grid.some((g) => g.row === r) && grid.filter((g) => g.row === r).every((g) => g.cell.name === "th");
    return Array.from({ length: rows }, (_, r) => {
      const own = grid.filter((g) => g.row === r), head = isHead(r), first = r === 0 || isHead(r - 1), total = own.length > 1 && heavy(own[0].cell);
      const cells = own.map((g) => {
        const last = g.col + g.cols === xs.length, w = ws.slice(g.col, g.col + g.cols).reduce((s, v) => s + v, 0) - (last ? 0 : 10), p = g.cell.children?.find((c) => c.name === "p");
        const items = head ? plain(said(g.cell).trim().toUpperCase(), w, 7, { bold: true, color: brown }, { high: 1.5, side: (p && (styleOf(p)["text-align"] as Side)) || "left" }) : blocks(g.cell.children, w, size);
        const l = items.at(-1); if (l) l.gap = 0;
        return { items, x: xs[g.col], w, back: hex(styleOf(g.cell)["background-color"]) };
      });
      const row = rowOf(cells, head ? { pad: 0 } : { pad: 7, least: size * 1.65 + 14, rule: first || total ? [ink, 1] : [hair, 0.75], long: xs.at(-1)! + ws.at(-1)! });
      if (head) { row.gap = 5; row.keep = true; }
      return row;
    });
  }
  const bold = (nodes: Node[] = []): Node[] => nodes.map((n) => (n.type === "text" ? { type: "tag", name: "strong", children: [n] } : { ...n, children: bold(n.children) }));
  const rich = (html: string, w: number, size: number) => blocks(parseDocument(html).children as unknown as Node[], w, size);

  // ----- The page -----
  let y = 112;
  function sheet() {
    if (head.mark) {
      doc.save().translate(land ? 421 : 212, land ? 106 : 152).scale(830 / 75).fillColor(ink).fillOpacity(0.045);
      for (const p of G) doc.path(p).fill("even-odd");
      doc.restore().fillOpacity(1);
    }
    doc.font("mark-600").fontSize(17).fillColor(ink).text("GRIFFITY", M, 69, { lineBreak: false, baseline: "alphabetic" });
    const w = doc.widthOfString("GRIFFITY");
    doc.font("mark-300").text("STUDIOS", M + w, 69, { lineBreak: false, baseline: "alphabetic" });
    if (awards.length) { const step = laurel.step * 0.96; doc.save().translate(right - (step * (awards.length - 1) + laurel.w * 0.96), 40).scale(0.96); drawAwards(doc, awards, 0, 0); doc.restore(); }
    y = 112;
  }
  const page = () => { doc.addPage(); sheet(); };
  const put = (items: Item[], x = M) => {
    for (let i = 0; i < items.length; i++) {
      let item = items[i];
      if (item.brk) { if (y > 113) page(); continue; }
      const needs = item.h + (item.keep && items[i + 1] ? (item.gap ?? 0) + items[i + 1].h : 0);
      if (y + needs > bottom && y > 113) {
        const c = item.h > bottom - 112 || item.h > 260 ? item.cut?.(bottom - y) : null;
        if (c) { c[0].draw(x, y); page(); items.splice(i, 1, c[1]); i--; continue; }
        page();
      }
      while (item.h > bottom - y + 0.5) { const c = item.cut?.(bottom - y); if (!c) break; c[0].draw(x, y); page(); item = c[1]; }
      item.draw(x, y); y += item.h + (item.gap ?? 0);
    }
  };
  const plain = (text: string, w: number, size: number, look: Look = {}, o: { side?: Side; high?: number } = {}) => lay(text.split("\n").flatMap((s, i) => [...(i ? [{ text: "\n" }] : []), { text: s }]), w, { size, look, ...o });
  const label = (text: string, w: number) => plain(text.toUpperCase(), w, 7, { bold: true, color: brown }, { high: 1.5 });
  const fields = (list: [string, string, number][], after: number) => {
    const gap = 16, sum = list.reduce((s, l) => s + l[2], 0), room = full - gap * (list.length - 1);
    let x = 0;
    const cells = list.map(([k, v, s]) => { const w = (room * s) / sum, c = { items: [...label(k, w), ...plain(v || "–", w, 9.5, { mid: true }, { high: 1.6 })], x, w }; x += w + gap; return c; });
    const row = rowOf(cells, { pad: 0 }); row.gap = after; return row;
  };
  const columns = (shares: number[]) => { const gap = 10, sum = shares.reduce((a, c) => a + c, 0), room = full - gap * (shares.length - 1); let x = 0; return shares.map((s) => { const w = (room * s) / sum, c = { x, w }; x += w + gap; return c; }); };
  const grid = (heads: string[], shares: number[], rows: (string | Item[])[][], after: number): Item[] => {
    const cols = columns(shares);
    const top = rowOf(cols.map((c, i) => ({ items: label(heads[i], c.w), ...c })), { pad: 0 }); top.gap = 5; top.keep = true;
    const list = rows.map((r, n) => rowOf(cols.map((c, i) => ({ items: typeof r[i] === "string" ? plain(r[i] as string, c.w, 9, i === 0 && shares[0] < 1 ? { mid: true } : {}, { high: 1.55 }) : (r[i] as Item[]), ...c })), { pad: 6, least: 26, rule: n ? [hair, 0.75] : [ink, 1] }));
    if (list.length) list.at(-1)!.gap = after;
    return [top, ...list];
  };
  const tidyEnd = (items: Item[]) => { const l = items.at(-1); if (l) l.gap = 0; return items; };
  const title = (text: string, size: number, after: number): Item[] => { const items = plain(text, full, size, { heavy: true }, { high: b.np ? 1.4 : 1.1 }); items.at(-1)!.gap = after; return items; };

  sheet();
  if (!d.blank) {
    if (d.cancelled) put(plain(`${b.np ? "रद्द" : "Cancelled"}: ${d.cancelled}`, full, 9.5, { mid: true, color: red }).map((i) => ({ ...i, gap: 4 })));
    if (big) {
      if (land && y < 113) y = 136;
      // On one line if it can be
      let size = b.np ? 32 : 40; while (size > 26 && pieces({ text: b.subject, heavy: true }, size).reduce((s, p) => s + p.w, 0) > full) size--;
      if (b.subject) put(title(b.subject, size, land ? 20 : 14));
      const rows = factRows(b.facts), tall = b.facts.some((f) => f.value.includes("\n"));
      put(rows.map((r, n) => {
        const gap = 16, room = full - gap * (r.length - 1), shares = r.length === 2 && !tall ? [1.4, 1] : r.map(() => 1), sum = shares.reduce((a, c) => a + c, 0);
        let x = 0;
        const row = rowOf(r.map((f, i) => { const w = (room * shares[i]) / sum, c = { x, w, items: [...label(f.label, w), ...plain(f.day ? broken(when(d.day, true)) : (/[a-z]/i.test(f.value) ? f.value : num(f.value)) || "–", w, 9.5, { mid: true }, { high: 1.6 })] }; x += w + gap; return c; }), { pad: 8.5, rule: n ? [hair, 0.75] : [ink, 1] });
        row.gap = n === rows.length - 1 ? 10 : 0;
        return row;
      }));
      // The last lines go with the signatures, so nobody signs a page without text
      const lines = b.signers.some((s) => !s.plain);
      const text = rich(d.html.replace(/(<p[^>]*>(\s|&nbsp;|<br[^>]*>)*<\/p>\s*)+$/, ""), full, base), rest = text.at(-1); if (rest) rest.gap = 0;
      let from = Math.max(0, text.length - 4); while (from > 0 && text[from - 1].keep) from--;
      const end = text.slice(from), pairs = Math.ceil(b.signers.length / 2);
      put(text.slice(0, from));
      if (pairs && lines && y > 113 && y + end.reduce((s, i) => s + i.h + (i.gap ?? 0), 0) + (b.close ? 24 : 0) + 34 + 88 * (pairs - 1) > bottom - 34) page();
      put(end);
    } else if (d.kind === "letter") {
      y = Math.max(y, 126);
      const no = d.number && `${t.ref}: ${d.number}`;
      const half = rowOf([{ items: plain(when(d.day, true), no ? 290 : full, 9, { mid: true }), x: 0, w: 290 }, { items: no ? plain(no, 183, 9, { color: soft }, { side: "right" }) : [], x: 300, w: 183 }], { pad: 0 }); half.gap = 22;
      put([half]);
      if (b.to) { const [first, ...rest] = b.to.split("\n"); const to = [...plain(first, 320, 9.5, { mid: true }, { high: 1.6 }), ...(rest.length ? plain(rest.join("\n"), 320, 9.5, { color: soft }, { high: 1.6 }) : [])]; to.at(-1)!.gap = 20; put(to); }
      if (b.subject) { const s = plain(`${t.subject}: ${b.subject}`, full, 11, { bold: true }, { high: 1.5 }); s.at(-1)!.gap = 10; put(s); }
      put(rich(d.html, full, 9.5));
    }
    if (d.kind === "minutes") {
      put(title(t.minutes, 40, 12));
      const time = b.start ? num(b.start) + (b.finish ? ` ${t.to} ${num(b.finish)}` : "") : "";
      put([fields([[t.meeting, d.title, 1.7], [t.date, broken(when(d.day, true)), 1.7], [t.time, time, 1]], 10), fields([[t.place, b.place, 1.7], [t.lead, b.lead, 1.35], [t.writer, b.writer, 1.35]], 10), fields([[t.came, b.came, 1.7], [t.away, b.away, 2.8]], 20)]);
      if (b.topics.length) put(grid(["", t.talk, t.decided], [0.28, 3.1, 2.3], b.topics.map((x, i) => { const cols = columns([0.28, 3.1, 2.3]); return [num(i + 1), tidyEnd([...(x.title ? plain(x.title, cols[1].w, 9, { mid: true }, { high: 1.55 }) : []), ...rich(x.talk, cols[1].w, 9)]), tidyEnd(rich(x.decided, cols[2].w, 9))]; }), 18));
      if (b.todo.length) put(grid([t.todo, t.who, t.when], [3.2, 1.3, 1.3], b.todo.map((x) => [x.what, x.who, broken(when(x.due))]), 18));
      if (plainText(d.html) || d.html.includes("<img")) { put([{ ...rowOf([{ items: label(t.more, full), x: 0, w: full }], { pad: 0 }), gap: 6, keep: true }]); put(rich(d.html, full, 9.5)); y += 6; }
      if (b.next) put([fields([[t.next, b.next, 1]], 6)]);
    }
    if (d.kind === "board") {
      put(title(t.board, b.np ? 32 : 40, 12));
      const q = enough(b.directors);
      put([fields([[t.no, num(b.no), 0.9], [t.date, broken(when(d.day, true)), 1.9], [t.start, num(b.start), 0.7], [t.finish, num(b.finish), 0.7]], 10), fields([[t.place, b.place, 2.2], [t.chair, b.chair, 1.7]], 10), fields([[t.notice, broken(when(b.notice)), 1.4], [t.total, num(q.all), 1], [t.present, num(q.here), 1], [t.enough, `${q.ok ? t.yes : t.nope}, ${num(q.share)}%`, 1]], 20)]);
      put(grid(["", t.directors, t.role, t.here], [0.28, 2.6, 1.7, 0.9], b.directors.map((x, i) => [num(i + 1), x.name, x.role, x.present ? t.yes : t.nope]), 18));
      put(grid(["", t.about], [0.28, 5.2], b.decisions.map((x, i) => [num(i + 1), x.title]), 18));
      if (b.last.length) put(grid([t.last, t.since], [3.2, 2.3], b.last.map((x) => [x.decided, x.since]), 18));
      if (y > 113) page();
      put(title(t.decisions, 30, 14));
      b.decisions.forEach((x, i) => {
        const r = result(x), name = rowOf([{ items: plain(`${num(i + 1)}.`, 20, 11, { bold: true }, { high: 1.5 }), x: 0, w: 20 }, { items: plain(x.title, full - 26, 11, { bold: true }, { high: 1.5 }), x: 26, w: full - 26 }], { pad: 8, rule: [ink, 1] }); name.keep = true;
        const text = rich(x.text, full, 9.5); if (text.length) text.at(-1)!.gap = 6;
        const last = r || x.other ? [fields([[t.yesVotes, num(x.yes || "0"), 0.5], [t.noVotes, num(x.no || "0"), 0.6], [t.noneVotes, num(x.none || "0"), 0.6], [t.result, r === "yes" ? t.accepted : r === "no" ? t.refused : r === "tie" ? t.tie : "–", 1], [t.other, x.other, 2.8]], 14)] : [];
        put([name, ...text, ...last]);
      });
      if (plainText(d.html) || d.html.includes("<img")) { y += 4; put([{ ...rowOf([{ items: label(t.more, full), x: 0, w: full }], { pad: 0 }), gap: 6, keep: true }]); put(rich(d.html, full, 9.5)); }
    }
    signatures();
  }

  /** The names under a paper, with the signature of everyone who signed */
  function signatures() {
    const of = (user: number | null) => (user === null ? undefined : d.signs.find((s) => s.user === user));
    const draw = (s: Signature, x: number, at: number, w: number, h: number) => { const k = Math.min(w / s.width, h / s.height); doc.image(s.picture, x, at - s.height * k + 3, { width: s.width * k, height: s.height * k }); };
    if (d.kind === "board") {
      y += 8;
      const cols = columns([0.28, 2.6, 2.6]), people = b.directors.filter((p) => p.present);
      const rows = grid(["", t.signed, t.signature], [0.28, 2.6, 2.6], people.map((p, i) => { const s = of(p.user); const box: Item[] = s ? [{ h: 26, draw: (x, at) => { draw(s, x, at + 24, 90, 26); const rows = plain(broken(when(s.day)), 110, 8, { color: soft }, { high: 1.5 }); rows.forEach((r, n) => r.draw(x + 100, at + (26 - rows.length * 12) / 2 + n * 12)); } }] : [{ h: 26, draw: () => {} }]; return [num(i + 1), plain(`${p.name}${p.role ? `\n${p.role}` : ""}`, cols[1].w, 9, {}, { high: 1.5 }), box]; }), 0);
      // All directors sign on one page when they fit
      if (y + tall(rows) > bottom && tall(rows) < bottom - 112) page();
      put(rows);
      return;
    }
    if (b.signers.length && b.signers.every((s) => s.plain)) return names();
    if (big) return ending();
    if (d.kind === "letter" && b.close) { y += 10; put(plain(b.close, full, 9.5)); }
    if (!b.signers.length) return;
    const w = b.signers.length === 1 ? 190 : (full - 30) / 2;
    for (let i = 0; i < b.signers.length; i += 2) {
      const row = b.signers.slice(i, i + 2);
      if (y + 92 > bottom) page();
      y += 44;
      row.forEach((p, n) => {
        const x = M + n * (w + 30), s = p.plain ? undefined : of(p.user);
        if (s) draw(s, x, y, Math.min(130, w - 6), 40);
        if (!p.plain) doc.moveTo(x, y).lineTo(x + w, y).lineWidth(0.75).strokeColor(ink).stroke();
        let at = y + 5;
        for (const item of [...(p.name ? plain(p.name, w, 9.5, { mid: true }, { high: 1.5 }) : []), ...(p.role ? plain(p.role, w, 8.5, { color: soft }, { high: 1.5 }) : []), ...(s ? plain(when(s.day), w, 8.5, { color: soft }, { high: 1.5 }) : [])]) { item.draw(x, at); at += item.h; }
      });
      y += 52;
    }
  }

  /** Only names, right under the closing words. No line and no space for a signature. */
  function names() {
    y += big ? 6 : 10;
    const close = b.close ? plain(b.close, full, base) : [], last = close.at(-1); if (last) { last.gap = 2; last.keep = true; }
    const rows: Item[] = [];
    b.signers.forEach((p, i) => { const own = [...(p.name ? plain(p.name, full, base, { mid: true }) : []), ...(p.role ? plain(p.role, full, 8.5, { color: soft }, { high: 1.5 }) : [])]; own.forEach((o, n) => { if (n < own.length - 1) o.keep = true; }); if (i < b.signers.length - 1 && own.length) own.at(-1)!.gap = 8; rows.push(...own); });
    put([...close, ...rows]);
  }

  /** Two names in a row, at the bottom of the page when there is room */
  function ending() {
    if (b.close) { y += 6; put(plain(b.close, full, base)); }
    const rows: (typeof b.signers)[] = []; for (let i = 0; i < b.signers.length; i += 2) rows.push(b.signers.slice(i, i + 2));
    if (!rows.length) return;
    const w = (full - 30) / 2, above = 42, below = 46, step = above + below, last = bottom - 34;
    // All of them on one page
    const start = last - step * (rows.length - 1);
    if (y + 33 > start && y > 113 && start > 150) page();
    y = Math.max(y > 113 ? y - 9 : y, start - above);
    for (const row of rows) {
      if (y + above > last + 1) page();
      y += above;
      row.forEach((p, n) => {
        const x = M + n * (w + 30), s = p.user === null || p.plain ? undefined : d.signs.find((q) => q.user === p.user);
        if (s) { const k = Math.min(130 / s.width, 38 / s.height); doc.image(s.picture, x, y - s.height * k + 3, { width: s.width * k, height: s.height * k }); }
        if (!p.plain) doc.moveTo(x, y).lineTo(x + w, y).lineWidth(0.75).strokeColor(ink).stroke();
        let at = y + 5;
        // Signed here: the day goes after “Date:”, or on the same line
        const role = s ? `${p.role.replace(/[.,।\s]*(Date|मिति):?\s*$/i, "")}${p.role ? ", " : ""}${when(s.day)}` : p.role;
        for (const item of [...(p.name ? plain(p.name, w, 9.5, { mid: true }, { high: 1.5 }) : []), ...(role ? plain(role, w, 8.5, { color: soft }, { high: 1.5 }) : [])]) { item.draw(x, at); at += item.h; }
      });
      y += below;
    }
  }

  // ----- At the bottom of every page, when their number is known -----
  const { count } = doc.bufferedPageRange();
  const [street, ...city] = paper.address.split(/,\s*(?=[^,]*,[^,]*$)/), phones = paper.phones.split(",").map((p) => p.trim()).filter(Boolean);
  for (let i = 0; i < count; i++) {
    doc.switchToPage(i);
    doc.rect(M, foot, 28, 2).fill(gold);
    let x = M;
    for (const col of [[street, city.join(", ")], phones.slice(0, 2), [paper.email, paper.website]]) {
      const rows = col.filter(Boolean).map((v) => pieces({ text: v, color: soft }, 8));
      rows.forEach((r, n) => line(r, 200, "left", 1.55, true, 8).draw(x, foot + 14 + n * 12.5));
      x += Math.max(0, ...rows.map((r) => r.reduce((s, p) => s + p.w, 0))) + 22;
    }
    if (d.blank) continue;
    const size = 48, edge = d.link ? right - size - 8 : right, w = Math.max(70, edge - x + 12);
    // White around it, because the big g would make it harder to scan
    if (d.link) { doc.rect(right - size - 5, foot - 5, size + 10, size + 10).fill("#fff"); drawCode(doc, d.link, right - size, foot, size); }
    const says = [...(d.link ? [t.scan] : []), d.link ? d.number : t.draft, [d.version > 1 && d.link && `${t.version} ${num(d.version)}`, count > 1 && `${t.page} ${num(i + 1)} ${t.of} ${num(count)}`].filter(Boolean).join(", ")].filter(Boolean);
    let fit = 7; while (fit > 4.5 && Math.max(...says.flatMap((s) => s.split("\n")).map((s) => pieces({ text: s }, fit).reduce((a, p) => a + p.w, 0))) > w) fit -= 0.25;
    const rows = says.flatMap((s) => plain(s, w + 1, fit, { color: d.link ? soft : red }, { side: "right", high: 1.5 }));
    let at = foot + size - rows.reduce((s, r) => s + r.h, 0);
    for (const r of rows) { r.draw(edge - w - 1, at); at += r.h; }
  }
  doc.end();
  return ready;
}

/** The g from the logo, 37 by 75 */
const G = [
  "M9.93 38.7s-6.81 2.87-7.65 7.04c0 0-1.27 4.95 3.75 7.04 0 0 8.18 1.7 20.47 5.1 1.35.37 5.26 3.31 4.3 7.76-.26 1.2-.91 2.28-1.73 3.19-1.77 1.96-5.63 5.55-9.73 5.04 0 0 5.96 2.82 11-.87.62-.46 1.17-1 1.7-1.57 1.55-1.67 4.32-5.19 4.83-9.29 0 0 .68-9.02-7.49-10.82-5.83-1.28-12.6-2.6-16.02-3.25-2.06-.4-3.95-1.5-4.98-3.16-1.03-1.66-1.34-3.9 1.55-6.21ZM18.1 39.2C8.12 39.2 0 31.1 0 21.13S8.12 3.05 18.1 3.05s18.09 8.11 18.09 18.08S28.08 39.2 18.1 39.2Zm0-31.88c-7.63 0-13.84 6.2-13.84 13.81 0 7.62 6.21 13.82 13.84 13.82 7.62 0 13.83-6.2 13.83-13.82 0-7.62-6.2-13.81-13.83-13.81ZM31.47 5.19a2.6 2.6 0 1 0 0-5.19 2.6 2.6 0 0 0 0 5.19Z",
];
