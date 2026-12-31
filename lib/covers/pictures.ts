import "server-only";
import path from "node:path";
import sharp, { type TrimOptions } from "sharp";
import { uploadDir } from "@/lib/cms/db";

/** Finds the file behind an address like /media/x.webp or /images/works/x.jpg. Only these two places are ever read. */
export function fileOf(url: string) {
  if (!/^\/(media|images|logos)\/[^\\]+$/.test(url) || url.includes("..") || !/\.(jpe?g|png|webp|avif|svg)$/i.test(url)) return null;
  return url.startsWith("/media/") ? path.join(uploadDir, path.basename(url)) : path.join(process.cwd(), "public", url);
}
const read = (url: string) => {
  const file = fileOf(url);
  if (!file) throw new Error(`Not a picture: ${url}`);
  // An SVG is drawn large first, so a small logo stays sharp
  return sharp(file, { failOn: "none", limitInputPixels: 80_000_000, ...(file.endsWith(".svg") ? { density: 300 } : {}) });
};

const kept = new Map<string, Promise<unknown>>();
/** Remembers the last results, because the same screenshot is used in many sizes and in every preview */
function keep<T>(key: string, make: () => Promise<T>): Promise<T> {
  const known = kept.get(key) as Promise<T> | undefined;
  if (known) return known;
  const made = make();
  kept.set(key, made);
  made.catch(() => kept.delete(key));
  if (kept.size > 60) kept.delete(kept.keys().next().value!);
  return made;
}

/** A picture cut to exactly this shape, ready to put inside a drawing */
export const cut = (url: string, width: number, height: number, from: "top" | "centre" = "centre") =>
  keep(`cut ${url} ${width}x${height} ${from}`, async () => {
    const data = await read(url).rotate().resize(Math.round(width), Math.round(height), { fit: "cover", position: from }).flatten({ background: "#ffffff" }).jpeg({ quality: 88 }).toBuffer();
    return `data:image/jpeg;base64,${data.toString("base64")}`;
  });

export type Whole = { uri: string; width: number; height: number; clear: boolean; back: string };
/**
 * A picture kept whole, without empty space around it. `clear` means it has a see-through background.
 * A logo on a white square often has soft edges or round corners. That is not see-through: `back` is the colour of its square.
 */
export const whole = (url: string, size = 900): Promise<Whole> =>
  keep(`whole ${url} ${size}`, async () => {
    const input = await read(url).rotate().resize(size, size, { fit: "inside" }).ensureAlpha().png().toBuffer();
    const cut = (image: Buffer, o: TrimOptions) => sharp(image).trim(o).png().toBuffer({ resolveWithObject: true }).catch(() => sharp(image).png().toBuffer({ resolveWithObject: true }));
    const opaque = (await sharp(input).stats()).isOpaque;
    const tight = opaque ? await sharp(input).png().toBuffer({ resolveWithObject: true }) : await cut(input, { threshold: 1 });
    const raw = await sharp(tight.data).ensureAlpha().resize(100, 100, { fit: "fill" }).raw().toBuffer();
    const at = (x: number, y: number) => raw.subarray((y * 100 + x) * 4, (y * 100 + x) * 4 + 4);
    let solid = 0;
    for (let k = 3; k < raw.length; k += 4) if (raw[k] > 200) solid++;
    if (solid < 9200) return { uri: `data:image/png;base64,${tight.data.toString("base64")}`, width: tight.info.width, height: tight.info.height, clear: true, back: "#ffffff" };
    // The colour of the square, a little inside its edge, when it is the same all the way round
    const edge = Array.from({ length: 80 }, (_, k) => k + 10).flatMap((k) => [at(k, 4), at(k, 95), at(4, k), at(95, k)]);
    const mean = [0, 1, 2].map((c) => edge.reduce((sum, p) => sum + p[c], 0) / edge.length) as Rgb;
    const even = edge.filter((p) => mean.reduce((sum, v, c) => sum + Math.abs(v - p[c]), 0) < 45).length > edge.length * 0.94;
    if (!even) return { uri: `data:image/png;base64,${tight.data.toString("base64")}`, width: tight.info.width, height: tight.info.height, clear: false, back: "#ffffff" };
    const back = hex(mean);
    // The outer rim is only the square itself, and often has a thin line from its soft edge
    const [rx, ry] = [Math.round(tight.info.width * 0.035), Math.round(tight.info.height * 0.035)];
    const inner = await sharp(tight.data).extract({ left: rx, top: ry, width: tight.info.width - 2 * rx, height: tight.info.height - 2 * ry }).png().toBuffer();
    const flat = await sharp(inner).flatten({ background: back }).png().toBuffer();
    const { data, info } = await cut(flat, { background: back, threshold: 24 });
    return { uri: `data:image/png;base64,${data.toString("base64")}`, width: info.width, height: info.height, clear: false, back };
  });

// ----- Colours -----

export type Rgb = [number, number, number];
export const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
export const hex = (c: Rgb) => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("")}`;
export const mix = (a: string, b: string, part: number) => { const [x, y] = [rgb(a), rgb(b)]; return hex(x.map((v, i) => v + (y[i] - v) * part) as Rgb); };
export const light = (colour: string) => { const [r, g, b] = rgb(colour).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

/** The strongest colours of a picture, the main one first. White, black and grey only count when there is nothing else. */
export const coloursOf = (url: string): Promise<string[]> =>
  keep(`colours ${url}`, async () => {
    const { data } = await read(url).rotate().resize(72, 72, { fit: "inside" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const groups = new Map<string, { n: number; sum: Rgb }>();
    const greys = { n: 0, sum: [0, 0, 0] as Rgb };
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      const c = [data[i], data[i + 1], data[i + 2]] as Rgb;
      const [low, high] = [Math.min(...c), Math.max(...c)];
      const grey = high - low < 28 || high < 26;
      if (grey) { if (high < 215) { greys.n++; c.forEach((v, k) => (greys.sum[k] += v)); } continue; }
      const [r, g, b] = c;
      const turn = high === r ? ((g - b) / (high - low) + 6) % 6 : high === g ? (b - r) / (high - low) + 2 : (r - g) / (high - low) + 4;
      const key = `${Math.round(turn * 2.5) % 15}-${Math.round(high / 86)}`;
      const group = groups.get(key) ?? { n: 0, sum: [0, 0, 0] as Rgb };
      group.n++;
      c.forEach((v, k) => (group.sum[k] += v));
      groups.set(key, group);
    }
    const all = [...groups.values()].sort((a, b) => b.n - a.n);
    const most = all[0]?.n ?? 0;
    const found = all.filter((g) => g.n > most * 0.08).map((g) => hex(g.sum.map((v) => v / g.n) as Rgb));
    if (greys.n > most * 0.15) found.push(hex(greys.sum.map((v) => v / greys.n) as Rgb));
    const different: string[] = [];
    for (const c of found) if (different.every((d) => rgb(d).reduce((sum, v, i) => sum + Math.abs(v - rgb(c)[i]), 0) > 70)) different.push(c);
    return different.slice(0, 4);
  });

/**
 * The logo as it is. When parts of it would disappear on this background, a logo in one colour gets another colour,
 * and a logo with several colours keeps them and stands on a white or dark square.
 */
export const logoOn = (url: string, background: string): Promise<Whole> =>
  keep(`logo ${url} ${background}`, async () => {
    const logo = await whole(url);
    if (!logo.clear) return logo;
    const input = Buffer.from(logo.uri.split(",")[1], "base64");
    const small = await sharp(input).resize(80, 80, { fit: "inside" }).ensureAlpha().raw().toBuffer();
    const seen: Rgb[] = [];
    for (let i = 0; i < small.length; i += 4) if (small[i + 3] >= 160) seen.push([small[i], small[i + 1], small[i + 2]]);
    const lost = (on: string) => seen.filter((c) => contrast(hex(c), on) < 1.9).length / Math.max(1, seen.length);
    if (!seen.length || lost(background) < 0.12) return logo;
    const middle = [0, 1, 2].map((c) => seen.map((p) => p[c]).sort((a, b) => a - b)[seen.length >> 1]) as Rgb;
    const alike = seen.filter((p) => p.reduce((sum, v, c) => sum + Math.abs(v - middle[c]), 0) < 110).length / seen.length;
    if (alike < 0.88) return { ...logo, clear: false, back: lost("#ffffff") < 0.5 ? "#ffffff" : "#16202a" };
    const alpha = await sharp(input).ensureAlpha().extractChannel(3).raw().toBuffer();
    const [r, g, b] = light(background) > 0.4 ? rgb(mix(background, "#000000", 0.78)) : [255, 255, 255];
    const flat = Buffer.alloc(alpha.length * 4);
    alpha.forEach((a, i) => { flat[i * 4] = r; flat[i * 4 + 1] = g; flat[i * 4 + 2] = b; flat[i * 4 + 3] = a; });
    const data = await sharp(flat, { raw: { width: logo.width, height: logo.height, channels: 4 } }).png().toBuffer();
    return { ...logo, uri: `data:image/png;base64,${data.toString("base64")}` };
  });
