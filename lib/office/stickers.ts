import "server-only";
import path from "node:path";
import PDFDocument from "pdfkit";
import QRCode from "qrcode";
import { stickers, type Squares, type StickerSize } from "./asset-words";
import { dir, gold, ink } from "./pdf";

/** Squares next to each other become one, so no thin lines show between them */
export function squares(link: string): Squares {
  const m = QRCode.create(link, { errorCorrectionLevel: "M" }).modules;
  let d = "";
  for (let r = 0; r < m.size; r++) for (let c = 0; c < m.size; c++) if (m.get(r, c)) { let n = 1; while (c + n < m.size && m.get(r, c + n)) n++; d += `M${c} ${r}h${n}v1h${-n}z`; c += n; }
  return { size: m.size, path: d };
}

const mm = 72 / 25.4;
/** After the design in Figma ("Assets with QR"). On A4 with lines to cut, or each sticker on a page of its own for a label printer. */
export function stickerPdf(list: { number: string; link: string }[], { size, sheet, skip, phone }: { size: StickerSize; sheet: boolean; /** Places already used on the first page */ skip: number; phone: string }): Promise<Buffer> {
  const s = stickers[size], page: [number, number] = sheet ? [210 * mm, 297 * mm] : [s.w * mm, s.h * mm];
  const doc = new PDFDocument({ size: page, margin: 0, autoFirstPage: false, font: path.join(dir, "poppins-latin-400.ttf"), info: { Title: "Stickers", Author: "Griffity Studios" } });
  for (const [name, file] of [["word", "montserrat-latin-600"], ["word-light", "montserrat-latin-300"], ["bold", "poppins-latin-600"], ["medium", "poppins-latin-500"], ["normal", "poppins-latin-400"]]) doc.registerFont(name, path.join(dir, `${file}.ttf`));
  const made = new Promise<Buffer>((done, fail) => { const parts: Buffer[] = []; doc.on("data", (p: Buffer) => parts.push(p)); doc.on("end", () => done(Buffer.concat(parts))); doc.on("error", fail); });
  const on = sheet ? s.across * s.down : 1, first = sheet ? skip : 0;
  list.forEach((one, i) => {
    const place = (i + first) % on;
    if (i === 0 || place === 0) doc.addPage();
    const x = sheet ? (210 - s.across * s.w) / 2 + (place % s.across) * s.w : 0, y = sheet ? (297 - s.down * s.h) / 2 + Math.floor(place / s.across) * s.h : 0;
    doc.save().translate(x * mm, y * mm).scale(mm);
    if (sheet) doc.rect(0, 0, s.w, s.h).lineWidth(0.08).stroke("#b9c1c6");
    const code = squares(one.link), side = size === "large" ? 19 : 14;
    doc.save().translate(3, size === "large" ? 3 : 1.8).scale(side / code.size).path(code.path).fill(ink).restore();
    /** Smaller when it would not fit */
    const text = (t: string, font: string, points: number, tx: number, ty: number, room: number, middle = false) => { doc.font(font).fontSize(points); const w = doc.widthOfString(t); if (w > room) doc.fontSize((points * room) / w); const real = Math.min(w, room); doc.fillColor(ink).text(t, middle ? tx + (room - real) / 2 : tx, ty, { lineBreak: false }); return real; };
    if (size === "large") {
      const w = text("GRIFFITY", "word", 2.35, 25, 4.3, 12);
      text("STUDIOS", "word-light", 2.35, 25 + w, 4.3, 12);
      doc.rect(25, 8.4, 5, 0.45).fill(gold);
      text(one.number, "bold", 3.4, 25, 10.1, 22.5);
      text("Scan if found", "normal", 1.9, 25, 15.9, 22.5);
      text(phone, "medium", 1.9, 25, 18.8, 22.5);
    } else text(one.number, "bold", 1.75, 1, 16.4, 18, true);
    doc.restore();
  });
  doc.end();
  return made;
}
