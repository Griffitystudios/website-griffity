import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { currentUser, usesWebsite } from "@/lib/admin/auth";

/** Shows the website with drafts, only to people who are signed in. */
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const draft = await draftMode();
  if (query.has("stop")) {
    draft.disable();
    redirect("/office");
  }
  if (!(await currentUser())) redirect("/office/login");
  if (!usesWebsite((await currentUser())!)) redirect("/office");
  draft.enable();
  const to = query.get("to") ?? "/";
  redirect(/^\/(?![/\\])/.test(to) ? to : "/");
}
