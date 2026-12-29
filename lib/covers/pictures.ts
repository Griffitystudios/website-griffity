import "server-only";
import path from "node:path";
import sharp from "sharp";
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

export type Whole = { uri: string; width: number; height: number; clear: boolean };
/** A picture kept whole, without empty space around it. `clear` means it has a see-through background. */
export const whole = (url: string, size = 900): Promise<Whole> =>
  keep(`whole ${url} ${size}`, async () => {
    const input = await read(url).rotate().resize(size, size, { fit: "inside" }).ensureAlpha().png().toBuffer();
    const clear = !(await sharp(input).stats()).isOpaque;
    const { data, info } = await (clear ? sharp(input).trim({ threshold: 1 }).png().toBuffer({ resolveWithObject: true }).catch(() => sharp(input).png().toBuffer({ resolveWithObject: true })) : sharp(input).png().toBuffer({ resolveWithObject: true }));
    return { uri: `data:image/png;base64,${data.toString("base64")}`, width: info.width, height: info.height, clear };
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

/** The logo as it is, or in one colour when parts of it would disappear on this background */
export const logoOn = (url: string, background: string): Promise<Whole> =>
  keep(`logo ${url} ${background}`, async () => {
    const logo = await whole(url);
    if (!logo.clear) return logo;
    const input = Buffer.from(logo.uri.split(",")[1], "base64");
    const small = await sharp(input).resize(80, 80, { fit: "inside" }).ensureAlpha().raw().toBuffer();
    let [seen, lost] = [0, 0];
    for (let i = 0; i < small.length; i += 4) {
      if (small[i + 3] < 160) continue;
      seen++;
      if (contrast(hex([small[i], small[i + 1], small[i + 2]]), background) < 1.9) lost++;
    }
    if (!seen || lost / seen < 0.12) return logo;
    const alpha = await sharp(input).ensureAlpha().extractChannel(3).raw().toBuffer();
    const [r, g, b] = light(background) > 0.4 ? rgb(mix(background, "#000000", 0.78)) : [255, 255, 255];
    const flat = Buffer.alloc(alpha.length * 4);
    alpha.forEach((a, i) => { flat[i * 4] = r; flat[i * 4 + 1] = g; flat[i * 4 + 2] = b; flat[i * 4 + 3] = a; });
    const data = await sharp(flat, { raw: { width: logo.width, height: logo.height, channels: 4 } }).png().toBuffer();
    return { ...logo, uri: `data:image/png;base64,${data.toString("base64")}` };
  });
