import "server-only";
import path from "node:path";
import * as fontkit from "fontkit";
import { degrees, PDFDocument, rgb } from "pdf-lib";
import QRCode from "qrcode";
import sharp from "sharp";
import { VERIFY } from "./code";
import type { CodeLook } from "./code-words";

// The QR code with its words as shapes. The same shapes go into the SVG, the PNG, and onto a PDF or a picture.

type Font = { unitsPerEm: number; layout: (text: string) => { advanceWidth: number; glyphs: { path: { toSVG: () => string; scale: (x: number, y: number) => { toSVG: () => string; translate: (x: number, y: number) => { toSVG: () => string } } } }[]; positions: { xAdvance: number; xOffset: number }[] } };
let font: Font | undefined;
const poppins = () => (font ??= fontkit.openSync(path.join(process.cwd(), "app/fonts/pdf/poppins-latin-500.ttf")) as unknown as Font);

/** One line of text as a path, ending at `right`, on the line `y` */
function textPath(text: string, right: number, y: number, size: number) {
  const run = poppins().layout(text), k = size / poppins().unitsPerEm;
  let x = right - run.advanceWidth * k, out = "";
  run.glyphs.forEach((g, i) => { out += g.path.scale(k, -k).translate(x + run.positions[i].xOffset * k, y).toSVG(); x += run.positions[i].xAdvance * k; });
  return out;
}
const lineWidth = (text: string, size: number) => (poppins().layout(text).advanceWidth * size) / poppins().unitsPerEm;

type Shapes = { w: number; h: number; path: string; back: string; ink: string };
/** In units of 1/100 of the code's side. The words are at the left, and take a third of its height. */
function shapes(link: string, look: Pick<CodeLook, "words" | "number" | "back" | "light">, number: string): Shapes {
  const m = QRCode.create(link, { errorCorrectionLevel: "M" }).modules, s = 100 / m.size, pad = look.back ? s * 3 : 0;
  const gap = 16, rows: [string, number][] = [...(look.words ? VERIFY.map((t): [string, number] => [t, 17]) : []), ...(look.number && number ? [[number, 10.5] as [string, number]] : [])];
  const left = rows.length ? Math.max(...rows.map(([t, size]) => lineWidth(t, size))) + gap : 0;
  let d = "";
  // Squares next to each other become one, so no thin lines show between them
  for (let r = 0; r < m.size; r++) for (let c = 0; c < m.size; c++) if (m.get(r, c)) { let n = 1; while (c + n < m.size && m.get(r, c + n)) n++; const f = (v: number) => +v.toFixed(3); d += `M${f(pad + left + c * s)} ${f(pad + r * s)}h${f(n * s)}v${f(s)}h${f(-n * s)}Z`; c += n; }
  // In the middle of the code's height
  let y = pad + 50 - rows.reduce((h, [, size]) => h + size * 1.4, 0) / 2;
  for (const [t, size] of rows) { d += textPath(t, pad + left - gap, y + size * 1.05, size); y += size * 1.4; }
  return { w: pad * 2 + left + 100, h: pad * 2 + 100, path: d, back: look.back ? (look.light ? "#04202f" : "#ffffff") : "", ink: look.light ? "#ffffff" : "#04202f" };
}
const svgOf = (s: Shapes, width: number) => `<svg xmlns="http://www.w3.org/2000/svg" width="${+width.toFixed(2)}" height="${+((width * s.h) / s.w).toFixed(2)}" viewBox="0 0 ${+s.w.toFixed(3)} ${+s.h.toFixed(3)}">${s.back ? `<rect width="100%" height="100%" fill="${s.back}"/>` : ""}<path fill="${s.ink}" d="${s.path}"/></svg>`;

export const codeSvg = (link: string, look: CodeLook, number: string) => { const s = shapes(link, look, number); return svgOf(s, (s.w / 100) * 300); };
/** Big enough for print: the code itself is 1200 dots wide */
export const codePng = (link: string, look: CodeLook, number: string) => { const s = shapes(link, look, number); return sharp(Buffer.from(svgOf(s, s.w * 12)), { limitInputPixels: false }).png().toBuffer(); };

/** Where it stands, from the top left of a page of `W` by `H` */
function spot(s: Shapes, look: CodeLook, W: number, H: number, mm: number) {
  // Never bigger than the page
  const k = Math.min((look.size * mm) / 100, (W - 2) / s.w, (H - 2) / s.h), w = s.w * k, h = s.h * k, edgeX = Math.min(look.edge * mm, (W - w) / 2), edgeY = Math.min(look.edge * mm, (H - h) / 2);
  return { k, w, h, x: look.place.endsWith("right") ? W - edgeX - w : look.place.endsWith("left") ? edgeX : (W - w) / 2, y: look.place.startsWith("top") ? edgeY : H - edgeY - h };
}
const colour = (hex: string) => rgb(...([1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number]));

export async function ontoPdf(file: Buffer, link: string, look: CodeLook, number: string) {
  const pdf = await PDFDocument.load(file, { updateMetadata: false }), all = pdf.getPages(), s = shapes(link, look, number);
  for (const page of look.pages === "all" ? all : [look.pages === "first" ? all[0] : all[all.length - 1]]) {
    // A page can be stored lying on its side and only be shown upright
    const box = page.getCropBox(), turn = ((page.getRotation().angle % 360) + 360) % 360, side = turn % 180 !== 0;
    const W = side ? box.height : box.width, H = side ? box.width : box.height, p = spot(s, look, W, H, 72 / 25.4);
    const [x, y] = turn === 90 ? [p.y, p.x] : turn === 180 ? [box.width - p.x, p.y] : turn === 270 ? [box.width - p.y, box.height - p.x] : [p.x, box.height - p.y];
    const at = { x: box.x + x, y: box.y + y, scale: p.k, rotate: degrees(turn), borderWidth: 0 };
    if (s.back) page.drawSvgPath(`M0 0H${s.w}V${s.h}H0Z`, { ...at, color: colour(s.back) });
    page.drawSvgPath(s.path, { ...at, color: colour(s.ink) });
  }
  return Buffer.from(await pdf.save());
}
export async function ontoPicture(file: Buffer, link: string, look: CodeLook, number: string) {
  const { data, info } = await sharp(file, { limitInputPixels: 120_000_000 }).rotate().toBuffer({ resolveWithObject: true });
  const s = shapes(link, look, number), p = spot(s, look, info.width, info.height, info.width / (info.width > info.height ? 297 : 210));
  const code = await sharp(Buffer.from(svgOf(s, p.w))).png().toBuffer();
  const made = sharp(data, { limitInputPixels: 120_000_000 }).keepIccProfile().composite([{ input: code, left: Math.max(0, Math.round(p.x)), top: Math.max(0, Math.round(p.y)) }]);
  return info.format === "png" ? made.png().toBuffer() : info.format === "webp" ? made.webp({ quality: 95 }).toBuffer() : made.jpeg({ quality: 95, chromaSubsampling: "4:4:4" }).toBuffer();
}
/** Can this file take a code? Gives back what is wrong, or nothing. */
export async function whyNot(file: Buffer): Promise<string> {
  if (file.subarray(0, 1024).includes("%PDF-")) return PDFDocument.load(file).then((p) => (p.getPageCount() ? "" : "This PDF has no pages."), (e) => (/encrypted/i.test(String(e)) ? "This PDF is locked with a password. Save it without one first." : "This PDF could not be read. Save it again as a PDF and try once more."));
  const m = await sharp(file, { limitInputPixels: 120_000_000 }).metadata().catch(() => null);
  return m && ["png", "jpeg", "webp"].includes(m.format ?? "") ? ((m.width ?? 0) < 300 ? "This picture is too small." : "") : "Use a PDF, PNG, JPG or WebP file.";
}
