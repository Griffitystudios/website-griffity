import type { ReadableStream as WebStream } from "node:stream/web";
import { currentUser } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { MAX_MB, takeUpload } from "@/lib/office/downloads";
import { addFile, mayUpload } from "@/lib/office/projects";

const no = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(request: Request) {
  // Only pages of this website may upload
  const origin = request.headers.get("origin");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== request.headers.get("host")) return no(403, "This upload did not come from the office.");
  const user = await currentUser();
  if (!user || user.mustSetCode) return no(401, "You are signed out. Sign in again.");
  if (!request.body) return no(400, "Choose a file first.");
  if (Number(request.headers.get("content-length")) > MAX_MB * 1024 ** 2) return no(413, `This file is too big. The most is ${MAX_MB} MB.`);
  const query = new URL(request.url).searchParams;
  const project = Number(query.get("project"));
  try {
    // Checked before the file is taken, so nobody can fill the disk for a project they are not in
    mayUpload(user, project);
    const file = await takeUpload(user, query.get("name") ?? "", request.body as unknown as WebStream);
    addFile(user, project, Number(query.get("task")) || null, file);
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof Problem) return no(400, error.message);
    console.error("Upload failed:", error);
    return no(500, "The upload did not work. Please try again.");
  }
}
