import type { ReadableStream as WebStream } from "node:stream/web";
import { currentUser, levelOf } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { MAX_MB, takeUpload } from "@/lib/office/downloads";

const no = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(request: Request) {
  // Only pages of this website may upload
  const origin = request.headers.get("origin");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== request.headers.get("host")) return no(403, "This upload did not come from the office.");
  const user = await currentUser();
  if (!user || user.mustSetCode) return no(401, "You are signed out. Sign in again.");
  if (levelOf(user, "downloads") < 2) return no(403, "Your role cannot add files.");
  if (!request.body) return no(400, "Choose a file first.");
  if (Number(request.headers.get("content-length")) > MAX_MB * 1024 ** 2) return no(413, `This file is too big. The most is ${MAX_MB} MB.`);
  try {
    return Response.json(await takeUpload(user, new URL(request.url).searchParams.get("name") ?? "", request.body as unknown as WebStream));
  } catch (error) {
    if (error instanceof Problem) return no(400, error.message);
    console.error("Upload failed:", error);
    return no(500, "The upload did not work. Please try again.");
  }
}
