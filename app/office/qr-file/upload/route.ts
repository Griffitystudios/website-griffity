import { readFile, rm } from "node:fs/promises";
import path from "node:path";
import type { ReadableStream as WebStream } from "node:stream/web";
import { currentUser, limit } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { privateDir } from "@/lib/cms/db";
import { whyNot } from "@/lib/office/code-draw";
import { mayTakeFile, setCodeFile } from "@/lib/office/custom-codes";
import { run } from "@/lib/office/db";
import { takeUpload } from "@/lib/office/downloads";

const no = (status: number, error: string) => Response.json({ error }, { status });
const MAX = 40;

/** The file a QR code is put on. Only super admins. */
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== request.headers.get("host")) return no(403, "This upload did not come from the office.");
  const user = await currentUser();
  if (!user || user.mustSetCode) return no(401, "You are signed out. Sign in again.");
  if (!user.admin) return no(403, "Only a super admin can do this.");
  const size = Number(request.headers.get("content-length"));
  if (!request.body || !size) return no(400, "Choose a file first.");
  if (size > MAX * 1024 ** 2) return no(413, `This file is too big. The most is ${MAX} MB.`);
  const query = new URL(request.url).searchParams, name = query.get("name") ?? "", id = Number(query.get("id"));
  if (!/\.(pdf|png|jpe?g|webp)$/i.test(name)) return no(400, "Use a PDF, PNG, JPG or WebP file.");
  try {
    limit(`qr-file:${user.id}`, 120, 60);
    mayTakeFile(id);
    const file = await takeUpload(user, name, request.body as unknown as WebStream), full = path.join(privateDir, file.id);
    const wrong = await readFile(full).then(whyNot);
    if (wrong) { await rm(full, { force: true }); run("DELETE FROM files WHERE id = ?", file.id); return no(400, wrong); }
    setCodeFile(id, file);
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof Problem) return no(400, error.message);
    console.error("Upload failed:", error);
    return no(500, "The upload did not work. Please try again.");
  }
}
