import "server-only";
import path from "node:path";
import PDFDocument from "pdfkit";
import QRCode from "qrcode";
import { getAwards } from "@/lib/content";
import { VERIFY } from "./code";
import { getSetting } from "./settings";

// Every office paper, drawn after the designs in Figma ("Invoice", "Quotation", "Receipt", "Payslip").
// Those frames are A4 in points, so the numbers below are the same numbers as in Figma.

type Side = "left" | "right";
type Weight = 400 | 500 | 600 | 700;
export type Column = { name: string; width: number; side?: Side };
export type Block =
  | { kind: "facts"; items: [string, string][] }
  | { kind: "text"; text: string; soft?: boolean }
  | { kind: "heading"; text: string }
  | { kind: "table"; columns: Column[]; rows: string[][]; total?: string[]; empty?: string }
  | { kind: "bar"; share: number; text: string }
  | { kind: "signatures"; people: [string, string][] };
type Head = { title: string; /** Another email address at the bottom than the company's */ mail?: string; amount?: [string, string]; /** Big and red, for papers that do not count */ stamp?: string };
/** Reports, letters and everything else with a free form */
export type Sheet = Head & { kind: "sheet"; about?: string; wide?: boolean; facts?: [string, string][]; blocks: Block[]; note?: string };
type Facts = { who: string; name: string; lines: string[]; rest: [string, string, string?][] };
/** The code that shows the paper is real, and the signature when someone signed */
export type Proof = { link: string; sign?: { name: string; day: string; picture: Buffer; width: number; height: number } };
/** Invoice, tax invoice and quotation */
export type Bill = Head & { kind: "bill"; facts: Facts; items: { name: string; detail: string; qty: string; rate: string; amount: string }[]; words: string; sums: [string, string][]; total: string; after?: [string, string][]; /** What is still open on older invoices, and everything together */ dues?: { rows: [string, string][]; total: string }; plan?: [string, string][]; notes?: string[]; bank?: [string, string][]; accept?: boolean; proof: Proof };
export type Receipt = Head & { kind: "receipt"; facts: Facts; about: [string, string][]; /** When one payment is for more invoices: number, total, paid now, still to pay. The receipt is a whole page then. */ list?: string[][]; /** When TDS or a fee was taken off */ parts: [string, string][]; words: string; proof: Proof };
export type Payslip = Head & { kind: "payslip"; facts: Facts; numbers: [string, string][]; earnings: [string, string][]; deductions: [string, string][]; earned: string; taken: string; net: string; words: string; extra?: string; signer: string };
export type Document = Sheet | Bill | Receipt | Payslip;

export const ink = "#04202f", soft = "#5b6b74", brown = "#8a5e10", line = "#d9dee1", gold = "#dba039", red = "#c62828";
export const dir = path.join(process.cwd(), "app/fonts/pdf");
const M = 42;

// Poppins has separate files for English, other Latin letters and Nepali. Each piece of text uses the one that has it.
export const script = (c: string) => { const n = c.codePointAt(0)!; if (n >= 0x966 && n <= 0x96f) return "digits"; return (n >= 0x900 && n <= 0x97f) || n === 0x20b9 || n === 0x200c || n === 0x200d || n === 0x25cc ? "devanagari" : (n >= 0x100 && n <= 0x2af && n !== 0x131 && n !== 0x152 && n !== 0x153) || (n >= 0x1e00 && n <= 0x1eff) ? "latin-ext" : "latin"; };
type Run = { font: string; text: string };
function runs(text: string, weight: Weight): Run[] {
  const out: Run[] = [];
  // Little pictures are in none of these fonts
  for (const c of text.replace(/\p{Extended_Pictographic}|\ufe0f/gu, "")) {
    const font = `${script(c)}-${weight}`;
    const last = out.at(-1);
    if (last && (last.font === font || (c === " " && last.font.startsWith("devanagari")))) last.text += c;
    else out.push({ font, text: c });
  }
  return out;
}
type Look = { w?: Weight; color?: string; side?: Side; width?: number; /** Letter spacing as a share of the size */ gap?: number; /** Line height as a share of the size */ high?: number };

/** The gold leaves with the awards, from the left edge of the first one */
export const laurel = { w: 67, h: 45, step: 83 };
export function drawAwards(doc: PDFKit.PDFDocument, awards: { year: string; lines: string[] }[], start: number, top: number) {
  awards.forEach((a, n) => {
    const x = start + n * laurel.step;
    doc.image(path.join(dir, "laurel.png"), x, top, { width: laurel.w });
    const big = a.lines.length === 1 ? 7.6 : a.lines.length === 2 ? 6.2 : 4.9;
    const size = (t: string, s: number, most = 41) => { while (s > 3 && doc.font("award").fontSize(s).widthOfString(t) > most) s -= 0.1; return s; };
    const small = a.lines.length === 1 ? 5.4 : 4.4;
    const rows: [string, number][] = [["BEST", a.lines.length === 3 ? 5.2 : 6], ...a.lines.map((t): [string, number] => [t, size(t, big)]), ["COMPANY", small], [/nepal/i.test(a.year) ? a.year.toUpperCase() : `NEPAL ${a.year}`, small]];
    let at = top + 21.3 - rows.reduce((h, [, s]) => h + s * 1.07, 0) / 2;
    for (const [t, s] of rows) { const w = doc.font("award").fontSize(s).widthOfString(t); at += s * 1.07; doc.fillColor(ink).text(t, x + (laurel.w - w) / 2, at - s * 0.18, { lineBreak: false, baseline: "alphabetic" }); }
  });
}
/** The QR code, `size` points wide */
export function drawCode(doc: PDFKit.PDFDocument, link: string, x: number, top: number, size: number) {
  const code = QRCode.create(link, { errorCorrectionLevel: "M" }).modules, step = size / code.size;
  for (let r = 0; r < code.size; r++) for (let c = 0; c < code.size; c++) if (code.get(r, c)) doc.rect(x + c * step, top + r * step, step + 0.03, step + 0.03);
  doc.fillColor(ink).fill();
}
export function addFonts(doc: PDFKit.PDFDocument) {
  for (const s of ["latin", "latin-ext", "devanagari"]) for (const w of [400, 500, 600, 700]) doc.registerFont(`${s}-${w}`, path.join(dir, `poppins-${s}-${w}.ttf`));
  // Poppins draws Nepali digits like English ones, so they come from Mukta
  for (const w of [400, 500, 600, 700]) doc.registerFont(`digits-${w}`, path.join(dir, `mukta-digits-${w}.ttf`));
  doc.registerFont("mark-600", path.join(dir, "montserrat-latin-600.ttf"));
  doc.registerFont("mark-300", path.join(dir, "montserrat-latin-300.ttf"));
  doc.registerFont("award", path.join(dir, "bellefair-latin-400.ttf"));
}

export async function makePdf(d: Document): Promise<Buffer> {
  const paper = getSetting("paper");
  const awards = await getAwards();
  // A5 lying down is half of an A4 page
  const doc = new PDFDocument({ size: d.kind === "receipt" && !d.list ? [595.28, 419.53] : "A4", layout: d.kind === "sheet" && d.wide ? "landscape" : "portrait", margin: 0, bufferPages: true, font: path.join(dir, "poppins-latin-400.ttf"), info: { Title: d.title, Author: paper.name } });
  addFonts(doc);
  const parts: Buffer[] = [];
  const ready = new Promise<Buffer>((done, fail) => { doc.on("data", (c: Buffer) => parts.push(c)); doc.on("end", () => done(Buffer.concat(parts))); doc.on("error", fail); });
  const W = doc.page.width, H = doc.page.height, right = W - M, full = W - M * 2, foot = H - 95;
  let y = 0;

  // ----- Drawing. `top` is the top of the text box, the way Figma counts. -----
  const wide = (text: string, size: number, o: Look = {}) => { const g = (o.gap ?? 0) * size; let w = 0; for (const r of runs(text, o.w ?? 400)) w += doc.font(r.font).fontSize(size).widthOfString(r.text) + g * [...r.text].length; return w - (text ? g : 0); };
  const put = (text: string, x: number, top: number, size: number, o: Look = {}) => {
    const g = (o.gap ?? 0) * size;
    let at = o.side === "right" ? x + (o.width ?? 0) - wide(text, size, o) : x;
    const base = top + (((o.high ?? 1.5) - 1.4) / 2 + 1.05) * size;
    for (const r of runs(text, o.w ?? 400)) {
      doc.font(r.font).fontSize(size).fillColor(o.color ?? ink).text(r.text, at, base, { lineBreak: false, baseline: "alphabetic", characterSpacing: g });
      at += doc.font(r.font).fontSize(size).widthOfString(r.text) + g * [...r.text].length;
    }
  };
  const wrap = (text: string, width: number, size: number, o: Look = {}) => {
    const lines: string[] = [];
    for (const part of text.replace(/\t/g, " ").split("\n")) {
      let now = "";
      for (let word of part.split(" ")) {
        while (wide(word, size, o) > width && [...word].length > 1) {
          let n = word.length - 1;
          while (n > 1 && wide(word.slice(0, n), size, o) > width) n--;
          if (now) { lines.push(now); now = ""; }
          lines.push(word.slice(0, n)); word = word.slice(n);
        }
        const next = now ? `${now} ${word}` : word;
        if (now && wide(next, size, o) > width) { lines.push(now); now = word; } else now = next;
      }
      lines.push(now);
    }
    return lines;
  };
  /** The biggest size that fits on one line */
  const fit = (text: string, width: number, size: number, least: number, o: Look = {}) => { while (size > least && wide(text, size, o) > width) size -= 0.5; return size; };
  const rule = (top: number, from = M, to = right, color = line, thick = 0.75) => doc.moveTo(from, top + thick / 2).lineTo(to, top + thick / 2).lineWidth(thick).strokeColor(color).stroke();
  const label = (text: string, x: number, top: number, o: Look = {}) => put(text.toUpperCase(), x, top, 7.5, { w: 600, color: brown, gap: 0.03, ...o });
  const value = (text: string, x: number, top: number, width: number) => put(text, x, top, fit(text, width, 9.5, 6.5, { w: 500 }), { w: 500 });
  const sign = (name: string, about: string, x: number, top: number, w: number) => { rule(top, x, x + w, ink); put(name, x, top + 5.7, 9, { w: 500 }); put(about, x, top + 19.7, 8.5, { color: soft }); };

  /** Bottom right: the code, and beside it either the signature or why there is none. `s` is the line, `up` the free space above it. */
  function proof(p: Proof, about: string, s: number, up: number, size: number, low: number) {
    const x = right - size, top = s + low - size, w = 118, from = x - 12 - w;
    drawCode(doc, p.link, x, top, size);
    if (!p.sign) {
      VERIFY.forEach((t, n) => put(t, from - 20, top + size / 2 - 14 + n * 14, 9.5, { w: 500, color: soft, side: "right", width: w + 20 }));
      return;
    }
    // The signature takes the place beside it, so the words stand above the code
    VERIFY.forEach((t, n) => put(t, x - 10, top - 15 + n * 7, 5, { w: 500, color: soft, side: "right", width: size + 10 }));
    const { name, day, picture, width, height } = p.sign;
    const k = Math.min((w - 6) / width, up / height);
    doc.image(picture, from, s - height * k + 3, { width: width * k, height: height * k });
    rule(s, from, from + w, ink);
    put(name, from, s + 4, fit(name, w, 9, 6, { w: 500 }), { w: 500 });
    put(about, from, s + 17, fit(about, w, 8, 6), { color: soft });
    put(new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }), from, s + 28.5, 8, { color: soft });
  }

  // ----- The same on every paper -----
  function header(top: number) {
    doc.font("mark-600").fontSize(15).fillColor(ink).text("GRIFFITY", M, top + 14.4, { lineBreak: false, baseline: "alphabetic" });
    const w = doc.widthOfString("GRIFFITY");
    doc.font("mark-300").text("STUDIOS", M + w, top + 14.4, { lineBreak: false, baseline: "alphabetic" });
    put(paper.name, M, top, 8.5, { w: 500, side: "right", width: full });
    // A long address goes on two short lines: the street, then the city and the country
    const place = paper.address.length > 36 ? paper.address.split(/,\s*(?=[^,]*,[^,]*$)/) : [paper.address];
    [...place, paper.pan && `PAN ${paper.pan}`].filter(Boolean).forEach((t, i) => put(t, M, top + 13 + i * 12, 8.5, { color: soft, side: "right", width: full }));
  }
  function footer(top: number) {
    rule(top);
    paper.phones.split(",").map((p) => p.trim()).slice(0, 3).forEach((p, i) => put(p, M, top + 25.9 + i * 12, 8, { color: soft }));
    [d.mail ?? paper.email, paper.website].forEach((p, i) => put(p, M, top + 25.9 + i * 12, 8, { color: soft, side: "right", width: full }));
    drawAwards(doc, awards, W / 2 - (laurel.w + laurel.step * (awards.length - 1)) / 2, top + 13);
  }
  /** The next page of a long paper */
  const page = () => { doc.addPage(); put(d.title, M, 36, 10, { w: 600 }); y = 56; rule(y); y += 18; };
  const room = (h: number, end = foot - 14) => { if (y + h > end) page(); };
  /** The big title, and the amount at the right */
  function title(top: number) {
    const [name, amount] = d.amount ?? ["", ""];
    const amountSize = amount ? fit(amount, 200, 19, 11, { w: 500, gap: -0.01 }) : 0;
    const space = full - (amount ? Math.max(wide(amount, amountSize, { w: 500, gap: -0.01 }), wide(name.toUpperCase(), 7.5, { w: 600, gap: 0.03 })) + 24 : 0);
    const big: Look = { w: 700, gap: -0.04, high: 1 };
    const size = fit(d.title, space, 52, 30, big);
    const rows = wrap(d.title, space, size, big);
    // A smaller title still stands on the same line as the amount
    rows.forEach((t, i) => put(t, M, top + (52 - size) * 0.85 + i * size * 1.05, size, big));
    if (amount) { label(name, M, top + 13, { side: "right", width: full }); put(amount, M, top + 24 + (19 - amountSize) * 0.975, amountSize, { w: 500, gap: -0.01, high: 1.25, side: "right", width: full }); }
    y = top + 76 + (rows.length - 1) * size * 1.05;
    if (d.stamp) wrap(d.stamp, full, 9.5, { w: 500 }).forEach((t, i) => put(t, M, y - 18 + i * 14, 9.5, { w: 500, color: red }));
  }
  function facts(f: Facts) {
    rule(y);
    label(f.who, M, y + 12.8);
    const names = wrap(f.name, 187, 11, { w: 500 });
    names.forEach((t, i) => put(t, M, y + 24.8 + i * 16, 11, { w: 500 }));
    const at = y + 42.8 + (names.length - 1) * 16;
    const lines = f.lines.filter(Boolean).flatMap((t) => wrap(t, 187, 9));
    lines.forEach((t, i) => put(t, M, at + i * 14, 9, { color: soft }));
    f.rest.forEach(([name, v, more], i) => { const x = [245, 387, 475][i] ?? 245; label(name, x, y + 12.8); value(v, x, y + 24.8, i ? 80 : 134); if (more) wrap(more, 80, 8).slice(0, 2).forEach((t, n) => put(t, x, y + 39.8 + n * 12, 8, { color: soft })); });
    y = Math.max(at + lines.length * 14, y + 56.8);
  }

  // ----- Invoice, tax invoice, quotation -----
  function bill(b: Bill) {
    header(36); title(115); facts(b.facts);
    const head = () => { label("Description", M, y); label("Qty", 337, y, { side: "right", width: 42 }); label("Rate", 389, y, { side: "right", width: 72 }); label("Amount", 471, y, { side: "right", width: 82 }); y += 17; };
    y += 30; head();
    for (const i of b.items) {
      const names = wrap(i.name, 285, 10, { w: 500 }), details = i.detail ? wrap(i.detail, 285, 8.5) : [];
      const h = 18.8 + names.length * 15 + details.length * 13;
      if (y + h > foot - 14) { page(); head(); }
      rule(y);
      names.forEach((t, n) => put(t, M, y + 9.7 + n * 15, 10, { w: 500 }));
      details.forEach((t, n) => put(t, M, y + 9.7 + names.length * 15 + n * 13, 8.5, { color: soft }));
      put(i.qty, 337, y + 9.7, 9.5, { side: "right", width: 42 }); put(i.rate, 389, y + 9.7, 9.5, { side: "right", width: 72 }); put(i.amount, 471, y + 9.7, 9.5, { w: 500, side: "right", width: 82 });
      y += h;
    }
    room(60 + b.sums.length * 19 + (b.after?.length ?? 0) * 17 + (b.dues ? 58 + b.dues.rows.length * 19 : 0));
    rule(y, M, right, ink, 1);
    label(b.dues ? "This invoice in words" : "In words", M, y + 13);
    wrap(b.words, 247, 9.5).forEach((t, i) => put(t, M, y + 26 + i * 14, 9.5));
    let at = y + 13;
    for (const [name, v] of b.sums) { put(name, 325, at, 9.5, { color: soft }); put(v, 325, at, 9.5, { side: "right", width: 228 }); at += 19; }
    rule(at, 325, right, gold, 1.5);
    put(b.dues ? "This invoice" : "Total", 325, at + 11.5, 11, { w: 600 }); put(b.total, 325, at + 9.5, 14, { w: 600, gap: -0.01, side: "right", width: 228 });
    at += 30.5;
    for (const [name, v] of b.after ?? []) { put(name, 325, at + 4, 9.5, { color: soft }); put(v, 325, at + 4, 9.5, { w: 500, side: "right", width: 228 }); at += 17; }
    if (b.dues) {
      at += 10; rule(at, 325); at += 11;
      for (const [name, v] of b.dues.rows) { put(name, 325, at, fit(name, 140, 9.5, 7), { color: soft }); put(v, 325, at, 9.5, { side: "right", width: 228 }); at += 19; }
      rule(at, 325, right, gold, 1.5);
      put("Total to pay", 325, at + 11.5, 11, { w: 600 }); put(b.dues.total, 325, at + 9.5, 14, { w: 600, gap: -0.01, side: "right", width: 228 });
      at += 34;
    }
    y = Math.max(at, y + 26 + wrap(b.words, 247, 9.5).length * 14);

    if (b.plan?.length || b.notes?.length) {
      const notes = (b.notes ?? []).flatMap((n) => wrap(n, 241.5, 9));
      const whens = (b.plan ?? []).map(([share, when]) => ({ share, rows: wrap(when, 197, 9) }));
      const h = 32 + Math.max(notes.length * 14.85, whens.reduce((t, w) => t + w.rows.length * 14 + 3, 0));
      y += 26; room(h); rule(y);
      if (whens.length) { label("Payment", M, y + 12.8); let py = y + 26.8; for (const w of whens) { put(w.share, M, py, 9, { w: 500 }); w.rows.forEach((t, i) => put(t, 86, py + i * 14, 9, { color: soft })); py += w.rows.length * 14 + 3; } }
      if (notes.length) { label("Good to know", 311.5, y + 12.8); notes.forEach((t, i) => put(t, 311.5, y + 26.8 + i * 14.85, 9, { color: soft, high: 1.65 })); }
      y += h;
    }
    // At the bottom of the last page
    if (y > foot - 104) page();
    const s = foot - 58.8;
    if (b.bank?.length) { const top = s + 19.7 - 14 - b.bank.length * 17 + 2; label("How to pay", M, top); b.bank.forEach(([k, v], i) => { put(k, M, top + 14 + i * 17, 9, { color: soft }); put(v, 96, top + 14 + i * 17, fit(v, 270, 9, 6)); }); }
    if (b.accept) { sign("Name and date:", "I accept this quotation", M, s, 210); }
    proof(b.proof, `For ${paper.name}`, s, 40, 56, 41);
  }

  function receipt(r: Receipt) {
    // One more row needs room, so everything above it moves up a little
    const up = r.parts.length ? 16 : 0;
    header(28 - up / 2); title(77 - up); y = 139 - up; facts(r.facts);
    y = Math.max(y + 12, 207.8 - up); rule(y);
    r.about.forEach(([name, v], i) => { const x = M + i * 131.8; label(name, x, y + 10.7); value(v, x, y + 22.7, 124); });
    // Up to five, so the columns are smaller
    if (r.parts.length) { y += 40; rule(y); const w = full / r.parts.length; r.parts.forEach(([name, v], i) => { const x = M + i * w; put(name.toUpperCase(), x, y + 10.7, fit(name.toUpperCase(), w - 8, 7.5, 5, { w: 600, gap: 0.03 }), { w: 600, color: brown, gap: 0.03 }); value(v, x, y + 22.7, w - 8); }); }
    const words = wrap(r.words, 260, 9).slice(0, 2), top = 291.9 - (words.length - 1) * 9;
    label("In words", M, top); words.forEach((t, i) => put(t, M, top + 13 + i * 13, 9));
    // The rows for TDS and fees leave less room
    proof(r.proof, `Received for ${paper.name}`, 288, r.parts.length ? 19 : 38, 50, 37.5);
  }
  /** For more than one invoice: a whole page with a table */
  function longReceipt(r: Receipt) {
    header(36); title(115); facts(r.facts);
    y += 16; rule(y);
    r.about.forEach(([name, v], i) => { const x = M + i * 131.8; label(name, x, y + 12.8); value(v, x, y + 24.8, 124); });
    y += 78;
    const at = [[M, 200], [262, 90], [362, 90], [463.28, 90]];
    const cells = (row: string[], size: number, o: Look = {}) => row.forEach((t, i) => (i ? put(t, at[i][0], y + 9.7, size, { side: "right", width: at[i][1], ...o }) : put(t, M, y + 9.7, size, { w: 500, ...o })));
    ["Invoice", "Invoice total", "Paid now", "Still to pay"].forEach((t, i) => label(t, at[i][0], y, i ? { side: "right", width: at[i][1] } : {})); y += 17;
    for (const row of r.list!) { room(34); rule(y); cells(row, 9.5); y += 34; }
    rule(y, M, right, ink, 1); y += 24;
    if (r.parts.length) { room(70); const w = full / r.parts.length; r.parts.forEach(([name, v], i) => { const x = M + i * w; put(name.toUpperCase(), x, y, fit(name.toUpperCase(), w - 8, 7.5, 5, { w: 600, gap: 0.03 }), { w: 600, color: brown, gap: 0.03 }); value(v, x, y + 12, w - 8); }); y += 48; }
    if (y > foot - 104) page();
    const s = foot - 58.8;
    label("In words", M, s - 4); wrap(r.words, 300, 9.5).slice(0, 3).forEach((t, i) => put(t, M, s + 9 + i * 14, 9.5));
    proof(r.proof, `Received for ${paper.name}`, s, 40, 56, 41);
  }

  function payslip(p: Payslip) {
    header(36); title(115); facts(p.facts);
    y += 16; rule(y);
    p.numbers.forEach(([name, v], i) => { const x = M + i * 87.8; put(name.toUpperCase(), x, y + 10.7, 7, { w: 600, color: brown, gap: 0.01 }); put(v || "–", x, y + 22.7, fit(v || "–", 80, 9, 6, { w: 500 }), { w: 500 }); });
    y += 66.7;
    const list = (name: string, rows: [string, string][], total: string, sum: string, x: number) => {
      label(name, x, y);
      let at = y + 17;
      for (const [k, v] of rows) { rule(at, x, x + 238.5); put(k, x, at + 7.7, fit(k, 160, 9.5, 7)); put(v, x, at + 7.7, 9.5, { side: "right", width: 238.5 }); at += 28.8; }
      rule(at, x, x + 238.5, ink, 1); put(total, x, at + 9, 10, { w: 600 }); put(sum, x, at + 9, 10, { w: 600, side: "right", width: 238.5 });
      return at;
    };
    y = Math.max(list("Earnings", p.earnings, "Total earned", p.earned, M), list("Deductions", p.deductions, "Total taken off", p.taken, 314.5)) + 52;
    if (y > foot - 150) page();
    rule(y, M, right, gold, 1.5);
    put("Take-home pay", M, y + 13.5, 12, { w: 600 }); put(p.net, M, y + 14.5, 20, { w: 600, gap: -0.02, side: "right", width: full });
    wrap(p.words, 340, 9).forEach((t, i) => put(t, M, y + 31.5 + i * 14, 9, { color: soft }));
    if (p.extra) wrap(p.extra, full, 9).forEach((t, i) => put(t, M, y + 65.5 + i * 14, 9, { color: soft }));
    put("Private. Only for the employee named above.", M, foot - 52, 8.5, { color: soft }); put("Questions? Write to hr@griffitystudios.com", M, foot - 39, 8.5, { color: soft });
    sign(p.signer, `For ${paper.name}`, 383, foot - 58.8, 170);
  }

  // ----- Reports, letters, lists -----
  function sheet(s: Sheet) {
    header(36); title(115);
    if (s.about) { const rows = wrap(s.about, full, 9.5); rows.forEach((t, i) => put(t, M, y - 14 + i * 14, 9.5, { color: soft })); y += rows.length * 14; }
    for (const b of [...(s.facts?.length ? [{ kind: "facts", items: s.facts } as Block] : []), ...s.blocks]) {
      if (b.kind === "heading") { room(90); y += 14; put(b.text, M, y, 12, { w: 600 }); y += 24; }
      if (b.kind === "text") { for (const t of wrap(b.text, full, 10)) { room(17); put(t, M, y, 10, { color: b.soft ? soft : ink, high: 1.65 }); y += 16.5; } y += 8; }
      if (b.kind === "facts") {
        const items = b.items.filter(([, v]) => v);
        const across = s.wide ? 6 : 4, w = full / across;
        for (let i = 0; i < items.length; i += across) {
          const row = items.slice(i, i + across).map(([k, v]) => ({ k, lines: wrap(v, w - 12, 9.5, { w: 500 }) }));
          const h = 36.8 + (Math.max(...row.map((r) => r.lines.length)) - 1) * 13;
          room(h); rule(y);
          row.forEach((r, n) => { label(r.k, M + n * w, y + 10.7); r.lines.forEach((t, j) => put(t, M + n * w, y + 22.7 + j * 13, 9.5, { w: 500 })); });
          y += h + 9;
        }
        y += 14;
      }
      if (b.kind === "bar") { room(40); doc.roundedRect(M, y, full, 5, 2.5).fill(line); if (b.share > 0) doc.roundedRect(M, y, Math.max(5, full * Math.min(1, b.share)), 5, 2.5).fill(gold); put(b.text, M, y + 10, 9.5, { color: soft }); y += 40; }
      if (b.kind === "table") {
        const sum = b.columns.reduce((t, c) => t + c.width, 0);
        let x = M;
        const cols = b.columns.map((c, i) => { const w = (c.width / sum) * full; const col = { ...c, x: x + (i ? 5 : 0), w: w - (i ? 5 : 0) - (i < b.columns.length - 1 ? 5 : 0) }; x += w; return col; });
        const many = b.columns.length > 8, size = many ? 8.5 : 9.5, step = size + 4;
        const head = () => { const names = cols.map((c) => wrap(c.name.toUpperCase(), c.w, many ? 7 : 7.5, { w: 600, gap: 0.03 })); cols.forEach((c, i) => names[i].forEach((t, j) => put(t, c.x, y + j * 10, many ? 7 : 7.5, { w: 600, color: brown, gap: 0.03, side: c.side, width: c.w }))); y += 7 + Math.max(...names.map((n) => n.length)) * 10; };
        const row = (cells: string[], total = false) => {
          const w: Weight = total ? 600 : 400;
          const rows = cols.map((c, i) => wrap(cells[i] ?? "", c.w, size, { w }));
          const h = 13 + Math.max(...rows.map((l) => l.length)) * step;
          if (y + h > foot - 14) { page(); head(); }
          rule(y, M, right, total ? ink : line, total ? 1 : 0.75);
          cols.forEach((c, i) => rows[i].forEach((t, j) => put(t, c.x, y + 6.3 + j * step, size, { w, side: c.side, width: c.w })));
          y += h;
        };
        room(70); head();
        for (const r of b.rows) row(r);
        if (!b.rows.length) { rule(y); put(b.empty ?? "Nothing here.", M, y + 9, 9.5, { color: soft }); y += 32; }
        if (b.total && b.rows.length) row(b.total, true); else rule(y);
        y += 20;
      }
      if (b.kind === "signatures") { if (y > foot - 74) page(); const n = b.people.length, w = n === 1 ? 170 : 210; b.people.forEach(([name, about], i) => sign(name, about, n === 1 ? right - w : i ? right - w : M, foot - 58.8, w)); y = foot - 14; }
    }
    if (s.note) for (const t of wrap(s.note, full, 9)) { room(14); put(t, M, y, 9, { color: soft }); y += 14; }
  }

  if (d.kind === "bill") bill(d);
  else if (d.kind === "receipt") { if (d.list) longReceipt(d); else receipt(d); }
  else if (d.kind === "payslip") payslip(d);
  else sheet(d);

  const { count } = doc.bufferedPageRange();
  for (let i = 0; i < count; i++) {
    doc.switchToPage(i);
    footer(d.kind === "receipt" && !d.list ? 330.9 : foot);
    if (count > 1) put(`Page ${i + 1} of ${count}`, M, i ? 37 : H - 24, 8, { color: soft, side: "right", width: full });
  }
  doc.end();
  return ready;
}

export const fileName = (name: string) => `${name.replace(/[^\p{L}\p{M}\p{N} ._-]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "Griffity"}.pdf`;
/** The file as an answer to the browser. It opens there; the person can save it. */
export const pdfFile = (data: Buffer, file: string) => new Response(new Uint8Array(data), { headers: { "content-type": "application/pdf", "content-disposition": `inline; filename="${file.replace(/[^\x20-\x7e]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(file)}`, "cache-control": "private, no-store", "x-content-type-options": "nosniff" } });
export const pdfAnswer = async (d: Document, name: string) => pdfFile(await makePdf(d), fileName(name));
