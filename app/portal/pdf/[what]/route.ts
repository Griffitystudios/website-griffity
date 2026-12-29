import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { limit } from "@/lib/admin/auth";
import { portalPaper } from "@/lib/office/papers";
import { pdfAnswer } from "@/lib/office/pdf";
import { portalAccount } from "@/lib/portal/auth";

export async function GET(request: NextRequest, { params }: { params: Promise<{ what: string }> }) {
  const me = await portalAccount();
  if (!me) redirect("/portal/login");
  const made = portalPaper(me, (await params).what, Number(request.nextUrl.searchParams.get("id")));
  if (!made) redirect("/portal");
  limit(`portal-pdf:${me.account}`, 100, 15);
  return pdfAnswer(made.document, made.name);
}
