import "server-only";
import { coloursOf, contrast, cut, light, logoOn, mix, whole } from "./pictures";
import { fit, wordmark, write } from "./text";

// Pictures for projects, in the colours of the client. One look can be a logo, a website in a browser, an app in phones and so on.

export type Piece = { kind: string; pictures: string[] };
export type ProjectSpec = { name: string; type: string; look: string; logo: string; colour: string; pictures: string[]; question: string; answer: string; pieces: Piece[]; fallback: string };
type Colours = { bg: string; tone: string; acc: string; dark: string; soft: string; fg: string };

export const projectShapes = {
  tall: { w: 590, h: 670, px: 1180 }, card: { w: 650, h: 500, px: 1300 }, small: { w: 300, h: 200, px: 600 }, home: { w: 700, h: 560, px: 1400 },
  closed: { w: 130, h: 560, px: 325 }, top: { w: 1440, h: 900, px: 2160 }, page: { w: 950, h: 500, px: 2090 }, share: { w: 1200, h: 630, px: 1200, jpg: true },
} as const;
export type ProjectShape = keyof typeof projectShapes;

const R = (x: number, y: number, w: number, h: number, c: string, r = 0, o = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ""}/>`;
const O = (x: number, y: number, r: number, c: string, o = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ""}/>`;
const P = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`;
const G = (s: string, x: number, y: number, k = 1, turn = 0) => `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${turn}) scale(${k.toFixed(4)})">${s}</g>`;
const W = "#ffffff";

let names = 0;
/** Cuts a drawing to a box with round corners */
const inside = (x: number, y: number, w: number, h: number, r: number, s: string) => { const id = `c${++names}`; return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath><g clip-path="url(#${id})">${s}</g>`; };
const photo = async (url: string, x: number, y: number, w: number, h: number, r: number, from: "top" | "centre" = "centre") => {
  const more = Math.min(3, 1500 / Math.max(w, h));
  return inside(x, y, w, h, r, `<image x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none" href="${await cut(url, w * more, h * more, from)}"/>`);
};

/** A drawing around 0,0. `hang` means the lower part may run out of the picture; `focus` is what a narrow card shows. */
type Scene = { art: string; w: number; h: number; hang?: boolean; focus?: number; ring?: boolean };

const phone = async (url: string) => R(-150, -310, 300, 620, "#120f16", 46) + (await photo(url, -141, -301, 282, 602, 38, "top"));
const browser = async (url: string) => R(-450, -310, 900, 620, W, 20) + ["#ff6058", "#ffbd2e", "#29c940"].map((c, i) => O(-422 + i * 22, -287, 6, c)).join("") + R(-150, -298, 300, 22, "#eceef0", 11) + inside(-450, -310, 900, 620, 20, await photo(url, -450, -264, 900, 574, 0, "top"));
const heart = "M0 14C-22 0 -22 -18 -11 -20Q-3 -20 0 -12Q3 -20 11 -20C22 -18 22 0 0 14Z";
const post = async (url: string, c: Colours) => R(-170, -250, 340, 500, W, 26) + O(-128, -210, 20, c.bg) + R(-96, -222, 110, 12, "#2a2f33", 6) + R(-96, -202, 70, 9, "#2a2f33", 4, 0.35) + (await photo(url, -150, -170, 300, 300, 0)) + G(P(heart, "#ef3355"), -128, 166) + R(-96, 156, 120, 12, "#2a2f33", 6, 0.55) + R(-150, 200, 220, 10, "#2a2f33", 5, 0.25);
const frame = async (url: string) => R(-332, -232, 664, 464, W, 26) + (await photo(url, -320, -220, 640, 440, 18));
const spark = "M0 -30C4 -8 8 -4 30 0C8 4 4 8 0 30C-4 8 -8 4 -30 0C-8 -4 -4 -8 0 -30Z";
const stand = (x: number, c: Colours) => { const e = (y: number, rx: number, ry: number, f: string, o = 1) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" opacity="${o}"/>`; return e(226, 230, 92, mix(c.bg, "#000000", 0.14)) + e(208, 230, 92, c.soft) + e(212, 130, 44, "#000000", 0.13); };

/** Draws one look, or nothing when the picture it needs is missing */
async function scene(look: string, spec: Pick<ProjectSpec, "pictures" | "question" | "answer">, c: Colours): Promise<Scene | null> {
  const [first, second, third] = spec.pictures;
  switch (look) {
    case "Website": case "System":
      return first ? { art: await browser(first), w: 900, h: 620, hang: true, focus: -0.2 } : null;
    case "App":
      if (!first) return null;
      return second ? { art: G(await phone(second), 172, 78, 0.94, 8) + G(await phone(first), -152, 0, 1, -6), w: 690, h: 700, hang: true, focus: -0.22 } : { art: await phone(first), w: 330, h: 640, hang: true };
    case "Marketing": case "Social media": {
      if (!first) return null;
      if (!second) return { art: await post(first, c), w: 400, h: 520, ring: true };
      if (!third) return { art: G(await post(second, c), 150, 14, 0.92, 7) + G(await post(first, c), -130, 0, 1, -4), w: 700, h: 560, ring: true, focus: -0.18 };
      return { art: G(await post(second, c), -235, 30, 0.86, -9) + G(await post(third, c), 235, 30, 0.86, 9) + G(await post(first, c), 0, 0, 1.06), w: 830, h: 550, ring: true };
    }
    case "Production": case "Video": {
      if (!first) return null;
      const corner = (x: number, y: number, a: number, b: number) => `<path d="M${x} ${y + b * 46}V${y}H${x + a * 46}" stroke="${W}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
      return { art: R(-360, -215, 720, 430, "#0b0f12", 26) + (await photo(first, -344, -199, 688, 398, 14)) + corner(-316, -171, 1, 1) + corner(316, -171, -1, 1) + corner(-316, 120, 1, -1) + corner(316, 120, -1, -1) + O(0, -10, 62, W) + P("M-18 -40L34 -10L-18 20Z", "#0b0f12") + R(-316, 160, 632, 8, W, 4, 0.45) + R(-316, 160, 220, 8, W, 4) + O(-96, 164, 12, W), w: 740, h: 450, ring: true };
    }
    case "3D": {
      if (!first) return null;
      const model = await whole(first, 1100);
      // Without a see-through background it cannot stand on the base, so it gets a frame
      if (!model.clear) return { art: await frame(first), w: 664, h: 464, ring: true };
      const place = (m: typeof model, x: number, foot: number, w: number, h: number) => { const k = Math.min(w / m.width, h / m.height); return `<image x="${x - (m.width * k) / 2}" y="${foot - m.height * k}" width="${m.width * k}" height="${m.height * k}" href="${m.uri}"/>`; };
      const wire = second ? await whole(second, 1100) : null;
      if (!wire?.clear) return { art: stand(0, c) + place(model, 0, 246, 400, 520), w: 560, h: 600 };
      return { art: stand(140, c) + `<ellipse cx="-220" cy="208" rx="160" ry="64" stroke="${c.fg}" stroke-width="2.5" stroke-dasharray="3 10" stroke-linecap="round" opacity=".55"/>` + place(wire, -220, 238, 280, 380) + place(model, 140, 246, 370, 480), w: 760, h: 580, focus: 0.18 };
    }
    case "Architecture": {
      if (!first) return null;
      if (!second) return { art: await frame(first), w: 664, h: 464, ring: true };
      return { art: G(await frame(first), -50, -10) + G(R(-124, -157, 264, 334, "#000000", 12, 0.22) + R(-132, -167, 264, 334, W, 12) + (await photo(second, -120, -155, 240, 310, 4)), 262, 95, 0.98, 7), w: 800, h: 520, ring: true, focus: -0.1 };
    }
    case "AI": {
      const top = O(-272, -198, 30, c.bg) + G(P(spark, light(c.bg) > 0.45 ? "#1b2227" : W), -272, -198, 0.62) + R(-226, -211, 150, 14, "#2a2f33", 7) + R(-226, -187, 90, 10, "#2a2f33", 5, 0.35) + R(-330, -150, 660, 2, "#000000", 0, 0.08);
      const stars = G(P(spark, c.acc), 338, -262, 1.5) + G(P(spark, c.fg), 396, -206, 0.6);
      if (first) return { art: R(-330, -255, 660, 510, c.soft, 34) + top + inside(-330, -255, 660, 510, 34, await photo(first, -330, -148, 660, 403, 0, "top")) + stars, w: 780, h: 560, ring: true };
      if (!spec.question || !spec.answer) return null;
      const ask = fit(spec.question, "medium", { width: 360, height: 78, size: 25, leading: 1.35 });
      const say = fit(spec.answer, "regular", { width: 440, height: 170, size: 25, leading: 1.4 });
      const [aw, ah] = [ask.width + 52, ask.height + 30];
      const on = light(c.bg) > 0.45 ? "#1b2227" : W;
      const box = Math.min(214, say.height + 34);
      return { art: R(-330, -255, 660, 510, c.soft, 34) + top + R(300 - aw, -122, aw, ah, c.bg, 26) + write(ask.lines, "medium", { x: 326 - aw, y: -107, size: ask.size, leading: 1.35, colour: on }) + R(-300, -100 + ah, say.width + 56, box, W, 26) + write(say.lines, "regular", { x: -272, y: -83 + ah, size: say.size, leading: 1.4, colour: "#1f262b" }) + (ah + box < 262 ? R(-300, 178, 600, 54, W, 27) + R(-272, 200, 150, 11, "#2a2f33", 5, 0.25) + O(272, 205, 20, c.bg) + `<path d="M272 214V197M264 204L272 196L280 204" stroke="${on}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>` : "") + stars, w: 780, h: 560, ring: true };
    }
    default: return null;
  }
}

type Area = { x: number; y: number; w: number; h: number };
/** Puts a scene into a part of the picture */
function place(s: Scene, a: Area) {
  const k = s.hang ? Math.min(a.w / s.w, a.h / (s.h * 0.66)) : Math.min(a.w / s.w, a.h / s.h);
  const y = s.hang ? a.y + Math.max((s.h * k) / 2, a.h / 2) : a.y + a.h / 2;
  return G(s.art, a.x + a.w / 2, y, k);
}

async function logoArt(spec: ProjectSpec, background: string, a: Area) {
  if (!spec.logo) {
    const text = fit(spec.name, "bold", { width: a.w, height: a.h, size: Math.min(a.h, a.w * 0.4), leading: 1.08, spacing: -0.045 });
    return write(text.lines, "bold", { x: a.x + a.w / 2, y: a.y + (a.h - text.height) / 2, size: text.size, leading: 1.08, spacing: -0.045, middle: true, colour: light(background) > 0.4 ? mix(background, "#000000", 0.75) : W });
  }
  const logo = await logoOn(spec.logo, background);
  const pad = logo.clear ? 0 : 0.1 * Math.min(a.w, a.h);
  const k = Math.min((a.w - 2 * pad) / logo.width, (a.h - 2 * pad) / logo.height);
  const [w, h] = [logo.width * k, logo.height * k];
  const [x, y] = [a.x + (a.w - w) / 2, a.y + (a.h - h) / 2];
  return (logo.clear ? "" : R(x - pad, y - pad, w + 2 * pad, h + 2 * pad, logo.back, pad)) + `<image x="${x}" y="${y}" width="${w}" height="${h}" href="${logo.uri}"/>`;
}

// ----- Full project: everything that was made, arranged by itself -----

type Slot = [x: number, y: number, w: number, h: number, wants: "wide" | "logo" | "tall" | "any"];
const plans: Record<number, Slot[]> = {
  1: [[0, 0, 12, 12, "any"]],
  2: [[5, 0, 7, 12, "wide"], [0, 0, 5, 12, "logo"]],
  3: [[0, 0, 7, 12, "wide"], [7, 0, 5, 5, "logo"], [7, 5, 5, 7, "tall"]],
  4: [[0, 0, 7, 7, "wide"], [7, 0, 5, 4.5, "logo"], [7, 4.5, 5, 7.5, "tall"], [0, 7, 7, 5, "any"]],
  5: [[0, 0, 7, 7, "wide"], [7, 0, 5, 4.5, "logo"], [7, 4.5, 5, 7.5, "tall"], [0, 7, 3.5, 5, "any"], [3.5, 7, 3.5, 5, "any"]],
  6: [[0, 0, 7, 6, "wide"], [7, 0, 5, 4, "logo"], [7, 4, 5, 8, "tall"], [0, 6, 4, 6, "any"], [4, 6, 3, 3.7, "any"], [4, 9.7, 3, 2.3, "any"]],
};
const strip = (n: number): Slot[] => (n >= 3 ? [[0, 0, 12, 2.4, "logo"], [0, 2.4, 12, 5.6, "tall"], [0, 8, 12, 4, "any"]] : [[0, 0, 12, 4, "logo"], [0, 4, 12, 8, "tall"]]);
const suits = { wide: ["Website", "System", "Video", "Architecture", "3D", "AI", "App"], logo: ["Logo", "Print", "Social media"], tall: ["App", "Social media", "3D", "Print", "AI", "Architecture"], any: [] as string[] };

async function tiles(spec: ProjectSpec, c: Colours, a: Area, slots: Slot[], pieces: Piece[]) {
  const left = [...pieces];
  const take = (wants: Slot[4]) => { for (const kind of suits[wants]) { const i = left.findIndex((p) => p.kind === kind); if (i >= 0) return left.splice(i, 1)[0]; } return left.shift()!; };
  const chosen = new Map<Slot, Piece>();
  for (const wants of ["logo", "tall", "wide", "any"] as const) for (const slot of slots) if (slot[4] === wants) chosen.set(slot, take(wants));
  const least = Math.min(a.w, a.h);
  const [pad, gap, round] = [least * 0.035, least * 0.022, least * 0.028];
  const [cw, ch] = [(a.w - 2 * pad + gap) / 12, (a.h - 2 * pad + gap) / 12];
  const fills: Record<string, string> = { Logo: c.acc, Website: c.tone, App: c.acc, System: c.dark, "Social media": c.tone, Video: c.dark, "3D": c.soft, Architecture: c.tone, AI: c.dark };
  let art = "";
  for (const [[sx, sy, sw, sh], piece] of chosen) {
    if (!piece) continue;
    const t: Area = { x: a.x + pad + sx * cw, y: a.y + pad + sy * ch, w: sw * cw - gap, h: sh * ch - gap };
    const fill = fills[piece.kind] ?? c.tone;
    let content = "";
    if (piece.kind === "Logo") content = await logoArt(spec, fill, { x: t.x + t.w * 0.17, y: t.y + t.h * 0.25, w: t.w * 0.66, h: t.h * 0.5 });
    else if (piece.kind === "Print" || piece.kind === "Something else") content = await photo(piece.pictures[0], t.x, t.y, t.w, t.h, round);
    else {
      const s = await scene(piece.kind, { pictures: piece.kind === "Social media" ? piece.pictures.slice(0, 1) : piece.pictures, question: "", answer: "" }, { ...c, bg: fill, fg: light(fill) > 0.4 ? "#1b2227" : W });
      const wide = piece.kind === "Website" || piece.kind === "System";
      // In a tall box a browser fills the height and runs out on the right
      if (s && wide && t.h > t.w * 1.05) { const k = (t.h * 0.76) / s.h; content = G(s.art, t.x + t.w * 0.11 + (s.w / 2) * k, t.y + t.h * 0.5, k); }
      else if (s) content = place(s, { x: t.x + t.w * 0.09, y: t.y + t.h * (s.hang ? 0.13 : 0.08), w: t.w * 0.82, h: t.h * (s.hang ? 0.87 : 0.84) });
    }
    art += inside(t.x, t.y, t.w, t.h, round, R(t.x, t.y, t.w, t.h, fill) + content);
  }
  return art;
}

// ----- Colours -----

async function coloursFor(spec: ProjectSpec): Promise<Colours> {
  const found = await coloursOf(spec.logo || spec.fallback || spec.pictures[0] || spec.pieces.flatMap((p) => p.pictures)[0] || "").catch(() => [] as string[]);
  const bg = spec.colour || found[0] || "#12303f";
  const pale = light(bg) > 0.4;
  const other = found.find((f) => f !== bg && contrast(f, bg) > 2.2);
  return { bg, tone: pale ? mix(bg, "#000000", 0.08) : mix(bg, W, 0.13), acc: other ?? (pale ? mix(bg, "#000000", 0.55) : mix(bg, W, 0.72)), dark: mix(bg, "#000000", pale ? 0.72 : 0.5), soft: mix(bg, W, 0.92), fg: pale ? mix(bg, "#000000", 0.8) : W };
}

/** What the picture would be when something is missing, so the panel can say it */
export const lookOf = (spec: ProjectSpec): string => {
  if (spec.look === "Full project") return spec.pieces.length >= 2 ? "Full project" : spec.logo ? "Logo" : "Name";
  if (spec.look === "Logo") return spec.logo ? "Logo" : "Name";
  if (spec.look === "AI") return spec.pictures.length || (spec.question && spec.answer) ? "AI" : spec.logo ? "Logo" : "Name";
  if (spec.look === "Name") return "Name";
  return spec.pictures.length ? spec.look : spec.logo ? "Logo" : "Name";
};

export async function drawProject(spec: ProjectSpec, shape: ProjectShape) {
  const { w, h } = projectShapes[shape];
  const look = lookOf(spec);
  const c = await coloursFor(spec);
  const named = shape === "tall" || shape === "card" || shape === "share";
  const back = R(0, 0, w, h, c.bg);

  // Where the drawing goes. The title of the project stands on the left in the wide ones.
  const whereHang: Record<ProjectShape, Area> = {
    tall: { x: w * 0.08, y: h * 0.24, w: w * 0.84, h: h * 0.76 }, card: { x: w * 0.12, y: h * 0.25, w: w * 0.76, h: h * 0.75 }, small: { x: w * 0.12, y: h * 0.14, w: w * 0.76, h: h * 0.86 }, home: { x: w * 0.1, y: h * 0.12, w: w * 0.8, h: h * 0.88 },
    closed: { x: 0, y: h * 0.14, w, h: h * 0.72 }, top: { x: w * 0.45, y: h * 0.17, w: w * 0.52, h: h * 0.83 }, page: { x: w * 0.14, y: h * 0.12, w: w * 0.72, h: h * 0.88 }, share: { x: 560, y: 74, w: 610, h: 556 },
  };
  const area = whereHang[shape];
  const still: Area = shape === "closed" ? area : { ...area, h: h - area.y - h * (named && shape !== "share" ? 0.06 : 0.1) };
  const ring = (x: number, y: number, r: number) => O(x, y, r, c.tone, 0.7);

  let art = "";
  if (look === "Full project") {
    const whole = shape === "share" ? { x: 500, y: 0, w: 700, h: 630 } : shape === "top" ? { x: 0, y: -60, w, h: h * 1.35 } : { x: 0, y: 0, w, h };
    const bare = shape === "top" || shape === "home";
    const rest = spec.pieces.filter((p) => p.kind !== "Logo");
    const pieces = bare && rest.length >= 2 ? rest : spec.pieces;
    const most = shape === "small" ? 2 : shape === "tall" ? 3 : shape === "share" || bare ? 4 : 6;
    const slots = shape === "closed" ? strip(pieces.length) : plans[Math.min(most, pieces.length, 6)];
    // In the small ones the logo and the first piece say the most
    art = await tiles(spec, c, whole, slots, shape === "small" ? [...pieces].sort((a, b) => Number(b.kind === "Logo") - Number(a.kind === "Logo")) : pieces);
    if (shape !== "share") return back + art;
  } else if (look === "Logo") {
    const [x, y] = shape === "share" ? [860, 315] : shape === "top" ? [w * 0.72, h * 0.42] : [w / 2, h * (shape === "home" ? 0.42 : 0.5)];
    const r = Math.min(w * (shape === "closed" ? 1.1 : 0.42), h * 0.42);
    art = ring(x, y, r) + (shape === "closed" ? await logoArt(spec, c.bg, { x: w * 0.16, y: y - w * 0.4, w: w * 0.68, h: w * 0.8 }) : await logoArt(spec, c.bg, { x: x - r * 0.72, y: y - r * 0.62, w: r * 1.44, h: r * 1.24 }));
    if (shape !== "share") return back + art; // the logo already says the name
  } else if (look === "Name") {
    art = O(w * 0.86, h * 0.98, Math.max(h * 0.55, Math.min(w, h) * 0.5), c.tone);
    if (shape === "card" || shape === "tall") {
      const text = fit(spec.name, "bold", { width: w * 0.78, height: h * 0.5, size: w * 0.19, leading: 1.05, spacing: -0.045 });
      return back + art + write(text.lines, "bold", { x: w / 2, y: (h - text.height) / 2, size: text.size, leading: 1.05, spacing: -0.045, middle: true, colour: c.fg });
    }
    if (shape !== "share") return back + art;
  } else {
    const s = (await scene(look, spec, c))!;
    if (shape === "closed") {
      const k = (h * (s.hang ? 0.66 : 0.62)) / s.h;
      return back + (s.ring ? ring(w / 2, h / 2, h * 0.42) : "") + G(s.art, w / 2 - (s.focus ?? 0) * s.w * k, h * (s.hang ? 0.54 : 0.5), k);
    }
    const a = s.hang ? area : still;
    art = (s.ring ? ring(a.x + a.w / 2, a.y + a.h / 2, Math.max(a.w, a.h) * 0.56) : "") + place(s, a);
  }

  if (shape === "share") {
    const text = fit(spec.name, "bold", { width: look === "Full project" ? 410 : look === "Name" ? 860 : 470, height: 330, size: 140, leading: 1.04, spacing: -0.05 });
    const type = fit(spec.type.toUpperCase(), "semibold", { width: 440, height: 34, size: 24, leading: 1.35, least: 13 });
    return back + art + write(type.lines.slice(0, 1), "semibold", { x: 64, y: 54, size: type.size, leading: 1.5, colour: contrast(c.acc, c.bg) > 3 ? c.acc : c.fg })
      + write(text.lines, "bold", { x: 60, y: 311 - text.height / 2, size: text.size, leading: 1.04, spacing: -0.05, colour: c.fg }) + wordmark(64, 542, 28, c.fg);
  }
  if (named) {
    const text = fit(spec.name, "bold", { width: w * 0.8, height: h * 0.13, size: h * (shape === "tall" ? 0.072 : 0.09), leading: 1.08, spacing: -0.035 });
    art += write(text.lines, "bold", { x: w * 0.065, y: h * 0.065, size: text.size, leading: 1.08, spacing: -0.035, colour: c.fg });
  }
  return back + art;
}
