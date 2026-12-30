import { rm } from "node:fs/promises";
import path from "node:path";
import type { ReadableStream as WebStream } from "node:stream/web";
import sharp from "sharp";
import { currentUser, limit } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { privateDir } from "@/lib/cms/db";
import { run } from "@/lib/office/db";
import { addPicture, mayAddPicture, PICTURE_MB } from "@/lib/office/docs";
import { takeUpload } from "@/lib/office/downloads";

const no = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(request: Request) {
  // Only pages of this website may upload
  const origin = request.headers.get("origin");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== request.headers.get("host")) return no(403, "This upload did not come from the office.");
  const user = await currentUser();
  if (!user || user.mustSetCode) return no(401, "You are signed out. Sign in again.");
  const size = Number(request.headers.get("content-length"));
  if (!request.body || !size) return no(400, "Choose a picture first.");
  if (size > PICTURE_MB * 1024 ** 2) return no(413, `This picture is too big. The most is ${PICTURE_MB} MB.`);
  const query = new URL(request.url).searchParams, name = query.get("name") ?? "";
  if (!/\.(png|jpe?g|webp)$/i.test(name)) return no(400, "Use a PNG, JPG or WebP picture.");
  try {
    limit(`doc-picture:${user.id}`, 120, 60);
    // Checked before the file is taken, so nobody can fill the disk with it
    const root = mayAddPicture(user, Number(query.get("doc")));
    const file = await takeUpload(user, name, request.body as unknown as WebStream);
    const full = path.join(privateDir, file.id);
    // The name can say anything, so the picture itself is looked at
    const kind = await sharp(full, { limitInputPixels: 80_000_000 }).metadata().then((m) => m.format, () => undefined);
    if (!["png", "jpeg", "webp"].includes(kind ?? "")) { await rm(full, { force: true }); run("DELETE FROM files WHERE id = ?", file.id); return no(400, "This picture could not be read. Use a PNG, JPG or WebP picture."); }
    return Response.json({ src: `/office/doc-file/${addPicture(root, file)}` });
  } catch (error) {
    if (error instanceof Problem) return no(400, error.message);
    console.error("Upload failed:", error);
    return no(500, "The upload did not work. Please try again.");
  }
}
