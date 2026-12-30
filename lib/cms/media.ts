import "server-only";
import { randomBytes } from "node:crypto";
import { readdirSync, statSync } from "node:fs";
import { rm, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { Problem } from "./clean";
import { all, one, run, uploadDir } from "./db";

export type Media = { url: string; name: string; kind: "image" | "video"; width: number | null; height: number | null; size: number; blur: string | null; at: number; by: string };
/** The same shape as an imported picture, so next/image accepts it as src */
export type Img = { src: string; width: number; height: number; blurDataURL?: string };

export const MAX_UPLOAD = 5.5 * 1024 * 1024;
const save = (m: Omit<Media, "at">) =>
  run("INSERT OR IGNORE INTO media (url, name, kind, width, height, size, blur, at, by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", m.url, m.name, m.kind, m.width, m.height, m.size, m.blur, Date.now(), m.by);

async function look(input: string | Buffer) {
  const image = sharp(input, { failOn: "none" });
  const { width = 0, height = 0, orientation = 1, format } = await image.metadata();
  const small = await sharp(input, { failOn: "none" }).rotate().resize(10, 10, { fit: "inside" }).webp({ quality: 40 }).toBuffer();
  const turned = orientation >= 5;
  return { width: turned ? height : width, height: turned ? width : height, format, blur: `data:image/webp;base64,${small.toString("base64")}` };
}

/** Pictures that came with the website itself, so they can be chosen in the library too. */
const folders = ["images/works", "images/products", "images/careers", "images/clientLogo", "images/blogs", "video"];
export async function addWebsiteFiles(only = folders) {
  const root = path.join(process.cwd(), "public");
  for (const folder of only) {
    for (const file of readdirSync(path.join(root, folder)).sort()) {
      const full = path.join(root, folder, file);
      const url = `/${folder}/${file}`;
      const size = statSync(full).size;
      if (file.endsWith(".mp4")) save({ url, name: file, kind: "video", width: null, height: null, size, blur: null, by: "Website" });
      else {
        try {
          const { width, height, blur } = await look(full);
          save({ url, name: file, kind: "image", width, height, size, blur, by: "Website" });
        } catch {
          console.warn("Could not read picture", url);
        }
      }
    }
  }
}

/** Pictures that came with a later version of the website */
export async function addNewWebsiteFiles() {
  if (!one("SELECT 1 FROM media WHERE url LIKE '/images/products/%'")) await addWebsiteFiles(["images/products"]);
  if (!one("SELECT 1 FROM media WHERE url LIKE '/video/durbar-%'")) await addWebsiteFiles(["video"]);
}

/** SVG files can carry scripts. These only need shapes and colours. */
const unsafeSvg = /<!ENTITY|<script|<foreignObject|<iframe|<image|<use[^>]+href\s*=\s*["'](?!#)|\son[a-z]+\s*=|javascript:|data:text/i;

export async function addUpload(file: File, by: string): Promise<Media> {
  if (file.size > MAX_UPLOAD) throw new Problem("This file is too big. The most is 5 MB.");
  const input = Buffer.from(await file.arrayBuffer());
  const base = file.name.replace(/\.[^.]*$/, "").replace(/[^\p{L}\p{M}\p{N} ._-]+/gu, " ").trim().slice(0, 80) || "picture";
  const key = `${randomBytes(9).toString("base64url")}`;
  let name: string, data: Buffer, info: { width: number | null; height: number | null; blur: string | null } = { width: null, height: null, blur: null };
  let kind: Media["kind"] = "image";

  if (input.subarray(4, 8).toString("latin1") === "ftyp" && /^(isom|iso\d|mp4\d|avc1|M4V |dash|MSNV|qt  )/.test(input.subarray(8, 12).toString("latin1"))) {
    if (input.subarray(8, 10).toString("latin1") === "qt") throw new Problem("Please save the video as MP4 first.");
    kind = "video";
    name = `${key}.mp4`;
    data = input;
  } else if (/^\s*(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE svg[^>[]*>\s*)?<svg[\s>]/i.test(input.subarray(0, 4000).toString("utf8"))) {
    if (unsafeSvg.test(input.toString("utf8"))) throw new Problem("This SVG has parts that are not allowed. Export it again as a plain SVG, or use a PNG.");
    name = `${key}.svg`;
    data = input;
    info = await look(input).catch(() => { throw new Problem("This SVG could not be read."); });
  } else {
    const image = sharp(input, { failOn: "error", limitInputPixels: 80_000_000 });
    const meta = await image.metadata().catch(() => null);
    if (!meta || !["jpeg", "png", "webp", "avif", "gif", "tiff"].includes(meta.format ?? "")) throw new Problem("Use a JPG, PNG, WebP or SVG picture, or an MP4 video.");
    // Upright, never wider than needed, and without the camera's hidden details such as the location
    data = await image.rotate().resize(2600, 2600, { fit: "inside", withoutEnlargement: true }).webp({ quality: 86 }).toBuffer().catch(() => { throw new Problem("This picture could not be read. Try saving it again."); });
    name = `${key}.webp`;
    info = await look(data);
  }
  await writeFile(path.join(uploadDir, name), data, { flag: "wx" });
  const media = { url: `/media/${name}`, name: base, kind, width: info.width, height: info.height, size: data.length, blur: info.blur, by };
  save(media);
  return { ...media, at: Date.now() };
}

export const listMedia = () => all<Media>("SELECT * FROM media ORDER BY at DESC, rowid DESC");

/** Where a file is used, including drafts */
export function usedIn(url: string): string[] {
  const like = `%${JSON.stringify(url).slice(1, -1).replace(/[\\%_]/g, "\\$&")}%`;
  return [
    ...all<{ slug: string }>("SELECT slug FROM items WHERE draft LIKE ?1 ESCAPE '\\' OR live LIKE ?1 ESCAPE '\\'", like).map((r) => r.slug),
    ...all<{ key: string }>("SELECT key FROM pages WHERE draft LIKE ?1 ESCAPE '\\' OR live LIKE ?1 ESCAPE '\\'", like).map((r) => r.key),
  ];
}

export async function removeMedia(url: string) {
  if (!url.startsWith("/media/")) throw new Problem("This file belongs to the website and cannot be deleted here.");
  const places = usedIn(url);
  if (places.length) throw new Problem(`This file is still used in: ${places.slice(0, 4).join(", ")}. Take it out there first.`);
  run("DELETE FROM media WHERE url = ?", url);
  await rm(path.join(uploadDir, path.basename(url)), { force: true });
}

export function img(url: unknown): Img | undefined {
  if (typeof url !== "string" || !url) return undefined;
  const m = one<Media>("SELECT * FROM media WHERE url = ?", url);
  if (!m) return { src: url, width: 1600, height: 1000 };
  const vector = url.endsWith(".svg");
  return { src: url, width: m.width || 1600, height: m.height || 1000, ...(m.blur && !vector ? { blurDataURL: m.blur } : {}) };
}
