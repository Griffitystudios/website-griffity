import { redirect } from "next/navigation";
import { currentUser } from "@/lib/admin/auth";
import { sendFile } from "@/lib/office/downloads";
import { emailFile } from "@/lib/office/emails";

const kinds: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp" };

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/office/login");
  if (user.mustSetCode) redirect("/office/phone-code");
  const file = emailFile(user, Number((await params).id));
  if (!file) return new Response("This file was not found.", { status: 404 });
  const answer = await sendFile(file);
  // Pictures in the text are shown, everything else is only downloaded
  const kind = file.inside && kinds[file.name.split(".").pop()!.toLowerCase()];
  if (kind && answer.ok) { answer.headers.set("Content-Type", kind); answer.headers.set("Content-Disposition", "inline"); }
  return answer;
}
