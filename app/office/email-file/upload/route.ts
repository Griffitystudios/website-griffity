import type { ReadableStream as WebStream } from "node:stream/web";
import { currentUser } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { takeUpload } from "@/lib/office/downloads";
import { attach, MAX_MB, mayAttach } from "@/lib/office/emails";

const no = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(request: Request) {
  // Only pages of this website may upload
  const origin = request.headers.get("origin");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== request.headers.get("host")) return no(403, "This upload did not come from the office.");
  const user = await currentUser();
  if (!user || user.mustSetCode) return no(401, "You are signed out. Sign in again.");
  const size = Number(request.headers.get("content-length"));
  if (!request.body || !size) return no(400, "Choose a file first.");
  if (size > MAX_MB * 1024 ** 2) return no(413, `This file is too big. All files together can be ${MAX_MB} MB.`);
  const query = new URL(request.url).searchParams;
  const email = Number(query.get("email"));
  try {
    // Checked before the file is taken, so nobody can fill the disk with it
    mayAttach(user, email, size);
    const file = await takeUpload(user, query.get("name") ?? "", request.body as unknown as WebStream);
    return Response.json(attach(user, email, file, query.get("inside") === "1"));
  } catch (error) {
    if (error instanceof Problem) return no(400, error.message);
    console.error("Upload failed:", error);
    return no(500, "The upload did not work. Please try again.");
  }
}
