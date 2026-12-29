import { redirect } from "next/navigation";
import { currentUser } from "@/lib/admin/auth";
import { sendFile } from "@/lib/office/downloads";
import { storedFile } from "@/lib/office/projects";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/office/login");
  if (user.mustSetCode) redirect("/office/phone-code");
  const file = storedFile(user, Number((await params).id));
  return file ? sendFile(file) : new Response("This file was not found.", { status: 404 });
}
