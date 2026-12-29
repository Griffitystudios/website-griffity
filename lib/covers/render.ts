import "server-only";
import { mkdir, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { dataDir } from "@/lib/cms/db";
import { getItem } from "@/lib/cms/store";
import { codeOf, draw, shapesOf, specOf, type Spec } from "./spec";

/** Finished pictures. They can always be made again, so this folder needs no backup. */
const folder = path.join(dataDir, "covers");

export async function picture(spec: Spec, shape: string, width?: number) {
  const { w, h, px, jpg } = shapesOf(spec.kind)[shape];
  const wide = width ?? px;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${wide}" height="${Math.round((wide * h) / w)}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" fill="none">${await draw(spec, shape)}</svg>`;
  const image = sharp(Buffer.from(svg), { unlimited: true });
  return jpg ? image.jpeg({ quality: 90, chromaSubsampling: "4:4:4" }).toBuffer() : image.webp({ quality: 90 }).toBuffer();
}

const busy = new Map<string, Promise<Buffer>>();
export type Found = { body: Buffer } | { moved: string } | null;

/** Finds or makes the picture behind an address like /covers/article-12-card-a1b2c3.webp */
export async function coverFile(file: string): Promise<Found> {
  const m = /^(article|project)-(\d{1,9})-([a-z]+)-([A-Za-z0-9]{8,20})\.(webp|jpg)$/.exec(file);
  if (!m) return null;
  const [, kind, id, shape, code] = m;
  const known = shapesOf(kind as Spec["kind"])[shape];
  const item = known && getItem(`${kind}s`, Number(id));
  if (!item) return null;
  // Only what is on the website, or the last saved draft for someone who looks at a preview
  const live = item.live && specOf(item.collection, item.id, item.live);
  const spec = [live, specOf(item.collection, item.id, item.draft)].find((x) => x && codeOf(x) === code);
  if (!spec) return live ? { moved: `/covers/${kind}-${id}-${shape}-${codeOf(live)}.${known.jpg ? "jpg" : "webp"}` } : null;

  const full = path.join(folder, `${kind}-${id}-${shape}-${code}`);
  const ready = await readFile(full).catch(() => null);
  if (ready) return { body: ready };
  let making = busy.get(full);
  if (!making) {
    making = (async () => {
      const body = await picture(spec, shape);
      await mkdir(folder, { recursive: true });
      // Older versions of this picture are not needed any more
      const keep = [item.live, item.draft].flatMap((d) => { const x = d && specOf(item.collection, item.id, d); return x ? [codeOf(x)] : []; });
      for (const old of await readdir(folder)) if (old.startsWith(`${kind}-${id}-${shape}-`) && !keep.some((c) => old.endsWith(`-${c}`))) await rm(path.join(folder, old), { force: true });
      await writeFile(`${full}.part`, body);
      await rename(`${full}.part`, full);
      return body;
    })();
    busy.set(full, making);
    making.finally(() => busy.delete(full)).catch(() => {});
  }
  return { body: await making };
}
