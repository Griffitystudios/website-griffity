import "server-only";
import { contrast, cut, mix } from "./pictures";
import { fit, wordmark, write } from "./text";

// Pictures for articles. Every topic has its own colours and drawing; the title writes itself.

const GOLD = "#dba039", NAVY = "#0a2a3d", CREAM = "#f3e8d3", PAPER = "#b9ad95";
type Look = { bg: string; fg: string; tone: string; ink: string; label: string; draw: (k: Look) => string };
const S = (d: string, c: string, w: number) => `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const F = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`;
const O = (x: number, y: number, r: number, c: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const R = (x: number, y: number, w: number, h: number, c: string, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const handle = (x: number, y: number, k: Look) => `<rect x="${x - 17}" y="${y - 17}" width="34" height="34" rx="4" fill="${k.bg}" stroke="${k.ink}" stroke-width="7"/>`;
const star = (x: number, y: number, r: number) => `M${x} ${y - r}C${x + r * 0.12} ${y - r * 0.3} ${x + r * 0.3} ${y - r * 0.12} ${x + r} ${y}C${x + r * 0.3} ${y + r * 0.12} ${x + r * 0.12} ${y + r * 0.3} ${x} ${y + r}C${x - r * 0.12} ${y + r * 0.3} ${x - r * 0.3} ${y + r * 0.12} ${x - r} ${y}C${x - r * 0.3} ${y - r * 0.12} ${x - r * 0.12} ${y - r * 0.3} ${x} ${y - r}Z`;
const G = "M9.93 38.7s-6.81 2.87-7.65 7.04c0 0-1.27 4.95 3.75 7.04 0 0 8.18 1.7 20.47 5.1 1.35.37 5.26 3.31 4.3 7.76-.26 1.2-.91 2.28-1.73 3.19-1.77 1.96-5.63 5.55-9.73 5.04 0 0 5.96 2.82 11-.87.62-.46 1.17-1 1.7-1.57 1.55-1.67 4.32-5.19 4.83-9.29 0 0 .68-9.02-7.49-10.82-5.83-1.28-12.6-2.6-16.02-3.25-2.06-.4-3.95-1.5-4.98-3.16-1.03-1.66-1.34-3.9 1.55-6.21ZM18.1 39.2C8.12 39.2 0 31.1 0 21.13S8.12 3.05 18.1 3.05s18.09 8.11 18.09 18.08S28.08 39.2 18.1 39.2Zm0-31.88c-7.63 0-13.84 6.2-13.84 13.81 0 7.62 6.21 13.82 13.84 13.82 7.62 0 13.83-6.2 13.83-13.82 0-7.62-6.2-13.81-13.83-13.81Z";

/** For details on top of the ink */
const on = (k: Look) => (k.ink === NAVY ? CREAM : NAVY);

/** Each drawing is 600 x 600 */
const looks: Record<string, Look> = {
  Tech: { bg: "#0c2c40", fg: "#ffffff", tone: "#1b4660", ink: "#ffffff", label: GOLD, draw: (k) => S("M196 150L56 300L196 450", k.tone, 62) + S("M404 150L544 300L404 450", k.tone, 62) + S("M352 110L248 490", GOLD, 62) },
  Design: { bg: "#f1e5cd", fg: NAVY, tone: "#e0cfa9", ink: NAVY, label: "#8a5b10", draw: (k) => O(300, 300, 235, k.tone) + S("M70 420C150 20 420 600 530 170", GOLD, 22) + S("M70 420L128 128M530 170L478 440", k.ink, 5) + O(128, 128, 14, k.ink) + O(478, 440, 14, k.ink) + handle(70, 420, k) + handle(530, 170, k) },
  Branding: { bg: "#cfe0e6", fg: NAVY, tone: "#b3ccd5", ink: NAVY, label: "#7a4f0c", draw: (k) => [168, 132].map((r) => `<circle cx="300" cy="218" r="${r}" stroke="${k.tone}" stroke-width="5"/>`).join("") + S("M40 218H560M300 20V580M40 500H560", k.tone, 5) + `<g transform="translate(173.3 70.6) scale(7)">${F(G, k.ink)}${O(31.47, 2.6, 2.75, GOLD)}</g>` },
  Marketing: { bg: "#1f6489", fg: "#ffffff", tone: "#2f7ba3", ink: CREAM, label: "#ffd98a", draw: (k) => F("M150 372L206 372L240 520Q242 540 222 540H188Q172 540 169 524Z", k.tone) + F("M96 236Q96 216 116 216H230V384H116Q96 384 96 364Z", k.tone) + F("M230 216L430 96V504L230 384Z", k.ink) + R(418, 84, 30, 432, GOLD, 15) + S("M498 222Q532 300 498 378", GOLD, 20) + S("M546 168Q604 300 546 432", GOLD, 20) },
  AI: { bg: "#d9dcee", fg: NAVY, tone: "#bfc4e0", ink: NAVY, label: "#7a4f0c", draw: (k) => F("M130 90H470Q530 90 530 150V390Q530 450 470 450H290L180 540V450H130Q70 450 70 390V150Q70 90 130 90Z", k.tone) + F(star(280, 270, 165), GOLD) + F(star(452, 152, 72), k.ink) + F(star(430, 382, 40), k.ink) },
  Production: { bg: "#efd3c4", fg: NAVY, tone: "#e0b9a5", ink: NAVY, label: "#7a4f0c", draw: (k) => O(300, 300, 245, k.tone) + R(100, 250, 400, 250, k.ink, 22) + R(136, 350, 190, 18, on(k), 9) + R(136, 392, 130, 18, on(k), 9) + F("M390 344L452 380L390 416Z", GOLD) + [0, 1, 2, 3].map((i) => F(`M${125 + i * 100} 250H${175 + i * 100}L${150 + i * 100} 306H${100 + i * 100}Z`, on(k))).join("") + `<g transform="rotate(-16 108 240)">${R(100, 172, 400, 66, k.ink, 14)}${[0, 1, 2, 3].map((i) => F(`M${112 + i * 95} 172H${160 + i * 95}L${188 + i * 95} 238H${140 + i * 95}Z`, GOLD)).join("")}</g>` },
  "3D": { bg: "#1f4a4d", fg: "#ffffff", tone: "#2f6367", ink: CREAM, label: GOLD, draw: (k) => S("M300 40L526 170V430L300 560L74 430V170ZM300 300V560M300 300L74 170M300 300L526 170", k.tone, 8) + F("M300 150L430 225L300 300L170 225Z", k.ink) + F("M170 225L300 300V450L170 375Z", GOLD) + F("M430 225L300 300V450L430 375Z", "#a8742a") + [[300, 40], [526, 170], [526, 430], [300, 560], [74, 430], [74, 170]].map(([x, y]) => O(x, y, 13, k.ink)).join("") },
  Architecture: { bg: "#dde5da", fg: NAVY, tone: "#c3d0be", ink: NAVY, label: "#7a4f0c", draw: (k) => R(70, 100, 460, 400, k.tone) + `<path d="M250 100H70V500H200M300 500H530V100H350M330 100V250M330 330V500M70 320H180M260 320H330M330 250H400M480 250H530" stroke="${k.ink}" stroke-width="20" stroke-linecap="square"/>` + S("M200 500V400A100 100 0 0 1 300 500", GOLD, 9) + S("M180 320V240A80 80 0 0 1 260 320", GOLD, 9) + S("M250 100H350", GOLD, 9) + S("M70 555H530M70 540V570M530 540V570", k.ink, 5) },
  News: { bg: "#2b4350", fg: "#ffffff", tone: "#3d5a69", ink: CREAM, label: GOLD, draw: (k) => `<g transform="rotate(7 300 300)">${R(120, 90, 380, 440, k.tone, 14)}</g><g transform="rotate(-5 300 300)">${R(110, 80, 380, 440, k.ink, 14)}${R(144, 116, 312, 40, on(k), 4)}${R(144, 170, 214, 20, on(k), 4)}${R(144, 218, 150, 150, GOLD, 6)}${[0, 1, 2, 3, 4].map((i) => R(318, 220 + i * 32, i === 4 ? 90 : 138, 13, PAPER, 4)).join("")}${[0, 1, 2].map((i) => R(144, 396 + i * 32, i === 2 ? 190 : 312, 13, PAPER, 4)).join("")}</g>` },
};

export type ArticleSpec = { title: string; topic: string; words: string; photo: string; turn: number; colour: string };
/** The background of every topic, to choose from */
export const articleColours = Object.values(looks).map((l) => l.bg);

/** The drawing of the topic in another colour. Letters and lines turn dark or light, whichever can be read best. */
function lookFor(topic: string, colour: string): Look {
  const own = looks[topic] ?? looks.News;
  if (!colour || colour === own.bg) return own;
  const ready = Object.values(looks).find((l) => l.bg === colour);
  const pale = contrast(NAVY, colour) > contrast("#ffffff", colour);
  const fg = pale ? NAVY : "#ffffff";
  // Gold cannot be seen on gold, orange and the like
  const accent = contrast(GOLD, colour) > 1.45 ? GOLD : pale ? "#ffffff" : CREAM;
  const label = ready?.label ?? [GOLD, "#7a4f0c", "#ffd98a"].find((l) => contrast(l, colour) > 4) ?? fg;
  return { bg: colour, fg, ink: pale ? NAVY : CREAM, tone: ready?.tone ?? (pale ? mix(colour, "#000000", 0.1) : mix(colour, "#ffffff", 0.13)), label, draw: (k) => own.draw(k).replaceAll(GOLD, accent) };
}
export const articleShapes = { share: { w: 1200, h: 630, px: 1200, jpg: true }, card: { w: 712, h: 475, px: 1424 }, list: { w: 270, h: 150, px: 540 } } as const;
export type ArticleShape = keyof typeof articleShapes;

const put = (art: string, x: number, y: number, s: number, turn = 0) => `<g transform="translate(${x} ${y}) scale(${s})${turn ? ` rotate(${turn} 300 300)` : ""}">${art}</g>`;

export async function drawArticle(a: ArticleSpec, shape: ArticleShape) {
  const { w, h } = articleShapes[shape];
  const k = lookFor(a.topic, a.colour);
  const back = R(0, 0, w, h, k.bg);
  const photo = async (x: number) => `<image x="${x}" y="0" width="${w - x}" height="${h}" preserveAspectRatio="none" href="${await cut(a.photo, (w - x) * 2, h * 2)}"/>`;

  if (shape === "list") return a.photo ? await photo(0) : back + put(k.draw(k), 72, 12, 0.21);
  if (shape === "card") {
    const text = a.words && fit(a.words, "bold", { width: a.photo ? 350 : 460, height: 215, size: a.words.length <= 18 ? 74.8 : 62.7, leading: 1.05, spacing: -0.04 });
    // Articles about the same topic stand next to each other, so the drawing has three positions
    // and it makes room when the words take three lines.
    const low = text && text.lines.length > 2 ? 46 : 0;
    const [x, y, k2, lean] = a.turn === 1 ? (a.topic === "Design" ? [253, 47 + low, 1.15, 0] : [292, 78 + low, 0.92, 0]) : a.turn === 2 ? [318, 158 + low / 2, 0.8, -14] : [324 + low / 2, 95 + low, 0.75, 0];
    const art = a.photo ? await photo(412) : text ? put(k.draw(k), x, y, k2, lean) : put(k.draw(k), 146, 28, 0.7);
    return back + art + (text ? write(text.lines, "bold", { x: 43, y: 33, size: text.size, leading: 1.05, spacing: -0.04, colour: k.fg }) : "");
  }
  const n = a.title.length;
  const text = fit(a.title, "bold", { width: n <= 24 ? 640 : 625, height: 392, size: n <= 24 ? 112 : n <= 40 ? 86 : n <= 56 ? 72 : n <= 80 ? 62 : 53, leading: 1.1, spacing: -0.035 });
  return back + (a.photo ? await photo(710) : put(k.draw(k), 694, 66, 0.83))
    + write([a.topic.toUpperCase()], "semibold", { x: 64, y: 52, size: 26, leading: 1.5, colour: k.label })
    + write(text.lines, "bold", { x: 62, y: 311 - text.height / 2, size: text.size, leading: 1.1, spacing: -0.035, colour: k.fg })
    + wordmark(64, 542, 28, k.fg);
}
