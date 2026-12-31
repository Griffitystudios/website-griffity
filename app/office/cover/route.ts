import { currentUser, levelOf } from "@/lib/admin/auth";
import { clean, Problem } from "@/lib/cms/clean";
import { getCollection, isShown } from "@/lib/cms/schema";
import { articleColours } from "@/lib/covers/article";
import { coloursOf } from "@/lib/covers/pictures";
import { lookOf } from "@/lib/covers/project";
import { picture } from "@/lib/covers/render";
import { shortWords, specOf } from "@/lib/covers/spec";

const no = (status: number, error: string) => Response.json({ error }, { status });
const sizes: Record<string, [shape: string, width: number][]> = { articles: [["share", 900], ["card", 520], ["list", 300]], projects: [["card", 900], ["share", 520], ["small", 300]] };

/** The pictures of an article or project while someone is still typing. Nothing is saved. */
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== request.headers.get("host")) return no(403, "This did not come from the admin panel.");
  const user = await currentUser();
  if (!user || user.mustSetCode) return no(401, "You are signed out. Sign in again.");
  if (!(Number(request.headers.get("content-length")) <= 100_000)) return no(413, "Too long.");
  try {
    const { collection, id, data } = await request.json();
    const c = getCollection(String(collection));
    if (!c || !sizes[c.key]) return no(400, "Nothing to draw.");
    if (levelOf(user, c.key as "articles" | "projects") < 1) return no(403, "Your role cannot see this.");
    const d = clean({ ...data, body: "" }, c.fields.filter((f) => isShown(f, data ?? {})), false);
    const spec = specOf(c.key, Number(id) || 0, d);
    if (!spec) return no(400, "Nothing to draw.");
    const pictures = await Promise.all(sizes[c.key].map(async ([shape, width]) => `data:image/${shape === "share" ? "jpeg" : "webp"};base64,${(await picture(spec, shape, width)).toString("base64")}`));
    if (spec.kind === "article") return Response.json({ pictures, words: shortWords(spec.data.title), colours: articleColours });
    const used = lookOf(spec.data);
    const missing = used === spec.data.look ? "" : { "Full project": "This look needs at least two parts with pictures under “What we made”.", Logo: "Add the logo of the client first.", AI: "This look needs a screenshot, or a question and its answer." }[spec.data.look as string] ?? "This look needs a picture. Add one under “Pictures inside the cover”.";
    return Response.json({ pictures, note: missing ? `${missing} Until then the ${used.toLowerCase()} is shown.` : used === "Name" && spec.data.logo ? "The logo is not shown with this look. Choose “Logo” to show it." : "", colours: spec.data.logo ? await coloursOf(spec.data.logo).catch(() => []) : [] });
  } catch (error) {
    if (error instanceof Problem) return no(400, error.message);
    console.error("Cover preview failed:", error);
    return no(500, "The picture could not be drawn. Try another file.");
  }
}
