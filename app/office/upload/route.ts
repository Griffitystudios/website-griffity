import { currentUser, levelOf } from "@/lib/admin/auth";
import { Problem } from "@/lib/cms/clean";
import { log } from "@/lib/cms/db";
import { addUpload, MAX_UPLOAD } from "@/lib/cms/media";

const no = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(request: Request) {
  // Only pages of this website may upload
  const origin = request.headers.get("origin");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== request.headers.get("host")) return no(403, "This upload did not come from the admin panel.");
  const user = await currentUser();
  if (!user || user.mustSetCode) return no(401, "You are signed out. Sign in again.");
  if (levelOf(user, "media") < 1) return no(403, "Your role cannot upload files. You can still choose from the library.");
  if (!(Number(request.headers.get("content-length")) <= MAX_UPLOAD + 10_000)) return no(413, "This file is too big. The most is 5 MB.");
  try {
    const file = (await request.formData()).get("file");
    if (!(file instanceof File) || !file.size) return no(400, "Choose a file first.");
    const media = await addUpload(file, user.name);
    log(user.name, `Uploaded ${media.name}`);
    return Response.json(media);
  } catch (error) {
    if (error instanceof Problem) return no(400, error.message);
    console.error("Upload failed:", error);
    return no(500, "The upload did not work. Please try again.");
  }
}
