import { redirect } from "next/navigation";
import { currentUser } from "@/lib/admin/auth";
import { docPicture } from "@/lib/office/docs";
import { sendFile } from "@/lib/office/downloads";

const kinds: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp" };

/** A picture in a letter or in minutes, for people who can read that paper */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/office/login");
  if (user.mustSetCode) redirect("/office/phone-code");
  const file = docPicture(user, Number((await params).id));
  if (!file) return new Response("This file was not found.", { status: 404 });
  const answer = await sendFile(file);
  const kind = kinds[file.name.split(".").pop()!.toLowerCase()];
  if (kind && answer.ok) { answer.headers.set("Content-Type", kind); answer.headers.set("Content-Disposition", "inline"); }
  return answer;
}
