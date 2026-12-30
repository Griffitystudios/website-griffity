import { redirect } from "next/navigation";
import { currentUser } from "@/lib/admin/auth";
import { codeFile } from "@/lib/office/custom-codes";
import { sendMade } from "@/lib/office/send-made";

/** ?kind=png or svg is the code alone, ?kind=file is the uploaded file with the code on it. ?look=1 opens it in the browser. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/office/login");
  if (user.mustSetCode) redirect("/office/phone-code");
  if (!user.admin) return new Response("Only a super admin can open this.", { status: 403 });
  const query = new URL(request.url).searchParams;
  return sendMade(await codeFile(Number((await params).id), query.get("kind") ?? ""), query.get("look") === "1");
}
