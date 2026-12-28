import { redirect } from "next/navigation";
import { currentUser, levelOf } from "@/lib/admin/auth";
import { countDownload, fileFor, sendFile } from "@/lib/office/downloads";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/office/login");
  if (user.mustSetCode) redirect("/office/phone-code");
  const id = Number((await params).id);
  const version = new URL(request.url).searchParams.get("v");
  const file = levelOf(user, "downloads") >= 1 && Number.isInteger(id) ? fileFor(user, id, version === null ? null : Number(version)) : null;
  if (!file) return new Response("This file was not found.", { status: 404 });
  countDownload(id);
  return sendFile(file);
}
