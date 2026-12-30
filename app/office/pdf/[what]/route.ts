import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { limit, requireUser } from "@/lib/admin/auth";
import { officePaper } from "@/lib/office/papers";
import { docFile, docOfReference, letterheadSample } from "@/lib/office/docs";
import { pdfAnswer, pdfFile } from "@/lib/office/pdf";

/** /office/pdf/invoice?id=12, /office/pdf/attendance?m=2027-01 and so on */
export async function GET(request: NextRequest, { params }: { params: Promise<{ what: string }> }) {
  const user = await requireUser();
  const { what } = await params, id = Number(request.nextUrl.searchParams.get("id"));
  if (what === "document" || what === "letter" || what === "letterhead") {
    limit(`pdf:${user.id}`, 200, 15);
    if (what === "letterhead" && !user.admin) redirect("/office");
    const file = what === "letterhead" ? { name: "Letterhead.pdf", data: await letterheadSample() } : await docFile(user, what === "letter" ? (docOfReference(id) ?? 0) : id);
    if (!file) redirect("/office");
    return pdfFile(file.data, file.name);
  }
  const made = officePaper(user, what, request.nextUrl.searchParams);
  if (!made) redirect("/office");
  limit(`pdf:${user.id}`, 200, 15);
  return pdfAnswer(made.document, made.name);
}
