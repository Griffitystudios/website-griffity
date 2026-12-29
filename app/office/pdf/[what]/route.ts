import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { limit, requireUser } from "@/lib/admin/auth";
import { officePaper } from "@/lib/office/papers";
import { pdfAnswer } from "@/lib/office/pdf";

/** /office/pdf/invoice?id=12, /office/pdf/attendance?m=2027-01 and so on */
export async function GET(request: NextRequest, { params }: { params: Promise<{ what: string }> }) {
  const user = await requireUser();
  const made = officePaper(user, (await params).what, request.nextUrl.searchParams);
  if (!made) redirect("/office");
  limit(`pdf:${user.id}`, 200, 15);
  return pdfAnswer(made.document, made.name);
}
