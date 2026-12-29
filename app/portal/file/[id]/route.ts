import { redirect } from "next/navigation";
import { sendFile } from "@/lib/office/downloads";
import { portalAccount } from "@/lib/portal/auth";
import { portalFile } from "@/lib/portal/data";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await portalAccount();
  if (!me) redirect("/portal/login");
  const file = portalFile(me.clientId, Number((await params).id));
  return file ? sendFile(file) : new Response("This file was not found.", { status: 404 });
}
