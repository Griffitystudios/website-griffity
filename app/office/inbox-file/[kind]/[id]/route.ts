import { redirect } from "next/navigation";
import { currentUser, levelOf } from "@/lib/admin/auth";
import { sendFile } from "@/lib/office/downloads";
import { inboxFile } from "@/lib/office/inbox";

export async function GET(_: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/office/login");
  if (user.mustSetCode) redirect("/office/phone-code");
  const { kind, id } = await params;
  const allowed = (kind === "message" && levelOf(user, "messages") > 0) || (kind === "application" && levelOf(user, "applications") > 0);
  const file = allowed && Number.isInteger(Number(id)) ? inboxFile(kind as "message" | "application", Number(id)) : null;
  return file ? sendFile(file) : new Response("This file was not found.", { status: 404 });
}
