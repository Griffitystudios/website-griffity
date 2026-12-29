import "server-only";
import path from "node:path";
import PDFDocument from "pdfkit";
import { getSetting } from "./settings";

// Real PDF files on Griffity paper. A document is a title and a list of blocks; tables run over as many pages as they need.

type Side = "left" | "right";
export type Column = { name: string; width: number; side?: Side };
export type Block =
  | { kind: "facts"; items: [string, string][] }
  | { kind: "text"; text: string; soft?: boolean; bold?: boolean }
  | { kind: "heading"; text: string }
  | { kind: "table"; columns: Column[]; rows: string[][]; total?: string[]; empty?: string }
  | { kind: "sums"; rows: [string, string, ("bold" | "soft")?][] }
  | { kind: "bar"; share: number; text: string }
  | { kind: "signatures"; people: [string, string][] };
export type Document = { title: string; about?: string; side?: [string, string][]; wide?: boolean; blocks: Block[]; note?: string };

const ink = "#051e2c", soft = "#5d676d", navy = "#00324d", line = "#e2e5e8", gold = "#dba039";
const dir = path.join(process.cwd(), "app/fonts/pdf");
const M = 46;

// Poppins has separate files for English, other Latin letters and Nepali. Each piece of text uses the one that has it.
const script = (c: string) => { const n = c.codePointAt(0)!; return n >= 0x900 && n <= 0x97f || n >= 0x20b9 && n <= 0x20b9 || n === 0x200c || n === 0x200d || n === 0x25cc ? "devanagari" : n >= 0x100 && n <= 0x2af && n !== 0x131 && n !== 0x152 && n !== 0x153 || n >= 0x1e00 && n <= 0x1eff ? "latin-ext" : "latin"; };
type Run = { font: string; text: string };
function runs(text: string, bold: boolean): Run[] {
  const out: Run[] = [];
  // Little pictures are in none of these fonts
  for (const c of text.replace(/\p{Extended_Pictographic}|\ufe0f/gu, "")) {
    const font = `${script(c)}-${bold ? 600 : 400}`;
    const last = out.at(-1);
    if (last && (last.font === font || (c === " " && last.font.startsWith("devanagari")))) last.text += c;
    else out.push({ font, text: c });
  }
  return out;
}

export function makePdf(d: Document): Promise<Buffer> {
  const paper = getSetting("paper");
  // The document starts with our own font, so none of the built-in ones is needed
  const doc = new PDFDocument({ size: "A4", layout: d.wide ? "landscape" : "portrait", margin: 0, bufferPages: true, font: path.join(dir, "poppins-latin-400.ttf"), info: { Title: d.title, Author: paper.name } });
  for (const s of ["latin", "latin-ext", "devanagari"]) for (const w of [400, 600]) doc.registerFont(`${s}-${w}`, path.join(dir, `poppins-${s}-${w}.ttf`));
  doc.registerFont("mark-600", path.join(dir, "montserrat-latin-600.ttf"));
  doc.registerFont("mark-300", path.join(dir, "montserrat-latin-300.ttf"));
  const parts: Buffer[] = [];
  const ready = new Promise<Buffer>((done, fail) => { doc.on("data", (c: Buffer) => parts.push(c)); doc.on("end", () => done(Buffer.concat(parts))); doc.on("error", fail); });
  const W = doc.page.width, H = doc.page.height, right = W - M, full = W - M * 2, bottom = H - 72;
  let y = 0;

  const wide = (text: string, size: number, bold = false) => runs(text, bold).reduce((w, r) => w + doc.font(r.font).fontSize(size).widthOfString(r.text), 0);
  const put = (text: string, x: number, at: number, size: number, o: { bold?: boolean; color?: string; side?: Side; width?: number } = {}) => {
    let left = o.side === "right" ? x + (o.width ?? 0) - wide(text, size, o.bold) : x;
    for (const r of runs(text, o.bold ?? false)) {
      // Nepali letters sit on the same line as English ones
      doc.font(r.font).fontSize(size).fillColor(o.color ?? ink).text(r.text, left, at, { lineBreak: false, baseline: "alphabetic" });
      left += doc.widthOfString(r.text);
    }
  };
  const wrap = (text: string, width: number, size: number, bold = false) => {
    const lines: string[] = [];
    for (const part of text.replace(/\t/g, " ").split("\n")) {
      let now = "";
      for (let word of part.split(" ")) {
        while (wide(word, size, bold) > width && word.length > 1) {
          let n = word.length - 1;
          while (n > 1 && wide(word.slice(0, n), size, bold) > width) n--;
          if (now) { lines.push(now); now = ""; }
          lines.push(word.slice(0, n)); word = word.slice(n);
        }
        const next = now ? `${now} ${word}` : word;
        if (now && wide(next, size, bold) > width) { lines.push(now); now = word; } else now = next;
      }
      lines.push(now);
    }
    return lines;
  };
  const rule = (at: number, color = line, from = M, to = right, thick = 0.6) => doc.moveTo(from, at).lineTo(to, at).lineWidth(thick).strokeColor(color).stroke();
  const label = (text: string, x: number, at: number, side?: Side, width?: number) => put(text, x, at, 7.5, { color: soft, side, width });
  const page = () => {
    doc.addPage();
    y = M + 10;
    put(d.title, M, y, 9, { bold: true });
    if (d.about) put(d.about.split("\n")[0].slice(0, 90), M, y, 8, { color: soft, side: "right", width: full });
    y += 12; rule(y); y += 20;
  };
  const room = (h: number) => { if (y + h > bottom) page(); };

  // Head of the first page
  y = M + 12;
  doc.font("mark-600").fontSize(15).fillColor(ink).text("GRIFFITY", M, y, { lineBreak: false, baseline: "alphabetic" });
  const mark = doc.widthOfString("GRIFFITY");
  doc.font("mark-300").text("STUDIOS", M + mark, y, { lineBreak: false, baseline: "alphabetic" });
  [paper.name, paper.address, paper.pan && `PAN / VAT ${paper.pan}`].filter(Boolean).forEach((t, i) => put(t, M, y - 6 + i * 11, 7.5, { bold: !i, color: i ? soft : ink, side: "right", width: full }));
  y += 58;
  const sideWidth = d.side?.length ? 170 : 0;
  const titleLines = wrap(d.title, full - sideWidth, 26, true);
  const top = y;
  for (const t of titleLines) { put(t, M, y + 6, 26, { bold: true }); y += 31; }
  if (d.about) for (const t of wrap(d.about, full - sideWidth, 9.5)) { put(t, M, y - 6, 9.5, { color: soft }); y += 14; }
  let sideY = top - 8;
  for (const [name, value] of d.side ?? []) { label(name, right - sideWidth, sideY, "right", sideWidth); put(value, right - sideWidth, sideY + 13, 9.5, { bold: true, side: "right", width: sideWidth }); sideY += 30; }
  y = Math.max(y, sideY) + 8;

  for (const b of d.blocks) {
    if (b.kind === "heading") { room(80); y += 12; put(b.text, M, y + 8, 12, { bold: true }); y += 22; }
    if (b.kind === "text") { for (const t of wrap(b.text, full, 10, b.bold)) { room(16); put(t, M, y + 9, 10, { color: b.soft ? soft : ink, bold: b.bold }); y += 15.5; } y += 7; }
    if (b.kind === "facts") {
      const items = b.items.filter(([, v]) => v);
      const across = d.wide ? 6 : 4;
      const w = full / across;
      for (let i = 0; i < items.length; i += across) {
        const row = items.slice(i, i + across).map(([k, v]) => ({ k, lines: wrap(v, w - 12, 9.5) }));
        const h = 24 + Math.max(...row.map((r) => r.lines.length)) * 13;
        room(h); rule(y);
        row.forEach((r, n) => { label(r.k, M + n * w, y + 14); r.lines.forEach((t, j) => put(t, M + n * w, y + 27 + j * 13, 9.5)); });
        y += h + 2;
      }
      y += 10;
    }
    if (b.kind === "bar") { room(34); doc.roundedRect(M, y, full, 5, 2.5).fill(line); if (b.share > 0) doc.roundedRect(M, y, Math.max(5, full * Math.min(1, b.share)), 5, 2.5).fill(gold); put(b.text, M, y + 20, 9.5, { color: soft }); y += 34; }
    if (b.kind === "table") {
      const sum = b.columns.reduce((t, c) => t + c.width, 0);
      let x = M;
      const cols = b.columns.map((c, i) => { const w = (c.width / sum) * full; const col = { ...c, x: x + (i ? 5 : 0), w: w - (i ? 5 : 0) - (i < b.columns.length - 1 ? 5 : 0) }; x += w; return col; });
      const size = b.columns.length > 8 ? 8 : 9;
      const head = () => { const lines = cols.map((c) => wrap(c.name, c.w, 7.5)); const h = Math.max(...lines.map((l) => l.length)) * 10 + 7; cols.forEach((c, i) => lines[i].forEach((t, j) => label(t, c.x, y + 8 + j * 10, c.side, c.w))); y += h; rule(y, navy); };
      const row = (cells: string[], bold = false) => {
        const lines = cols.map((c, i) => wrap(cells[i] ?? "", c.w, size, bold));
        const h = Math.max(...lines.map((l) => l.length)) * (size + 3.6) + 9;
        if (y + h > bottom) { page(); head(); }
        cols.forEach((c, i) => lines[i].forEach((t, j) => put(t, c.x, y + size + 5 + j * (size + 3.6), size, { bold, side: c.side, width: c.w })));
        y += h;
        rule(y);
      };
      room(60); head();
      for (const r of b.rows) row(r);
      if (!b.rows.length) { put(b.empty ?? "Nothing here.", M, y + 16, 9.5, { color: soft }); y += 26; rule(y); }
      if (b.total && b.rows.length) { rule(y, navy); row(b.total, true); }
      y += 14;
    }
    if (b.kind === "sums") {
      const w = 240, x = right - w;
      room(b.rows.length * 18 + 10);
      for (const [name, value, look] of b.rows) {
        const size = look === "bold" ? 11.5 : 9.5;
        if (look === "bold") { rule(y + 1, navy, x); y += 6; }
        put(name, x, y + 11, size, { bold: look === "bold", color: look === "soft" ? soft : ink });
        put(value, x, y + 11, size, { bold: look === "bold", color: look === "soft" ? soft : ink, side: "right", width: w });
        y += look === "bold" ? 21 : 17;
      }
      y += 10;
    }
    if (b.kind === "signatures") {
      room(90); y = Math.max(y + 40, Math.min(bottom - 34, y + 60));
      const w = (full - 34 * (b.people.length - 1)) / b.people.length;
      b.people.forEach(([name, about], i) => { const x = M + i * (w + 34); rule(y, navy, x, x + w); put(name, x, y + 15, 9.5, { bold: true }); put(about, x, y + 28, 9, { color: soft }); });
      y += 40;
    }
  }
  if (d.note) { y += 4; for (const t of wrap(d.note, full, 9)) { room(14); put(t, M, y + 8, 9, { color: soft }); y += 13.5; } }

  // Foot of every page
  const { count } = doc.bufferedPageRange();
  const made = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kathmandu" });
  for (let i = 0; i < count; i++) {
    doc.switchToPage(i);
    rule(H - 52);
    put([paper.phones, paper.email, paper.website].filter(Boolean).join("   "), M, H - 37, 7.5, { color: soft });
    put(count > 1 ? `Made on ${made}   Page ${i + 1} of ${count}` : `Made on ${made}`, M, H - 37, 7.5, { color: soft, side: "right", width: full });
  }
  doc.end();
  return ready;
}

/** The file as an answer to the browser. It opens there; the person can save it. */
export async function pdfAnswer(d: Document, name: string) {
  const file = `${name.replace(/[^\p{L}\p{M}\p{N} ._-]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "Griffity"}.pdf`;
  return new Response(new Uint8Array(await makePdf(d)), { headers: { "content-type": "application/pdf", "content-disposition": `inline; filename="${file.replace(/[^\x20-\x7e]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(file)}`, "cache-control": "private, no-store", "x-content-type-options": "nosniff" } });
}
