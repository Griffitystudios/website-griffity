import { redirect } from "next/navigation";
import { currentUser, levelOf } from "@/lib/admin/auth";
import { referencesCsv, today } from "@/lib/office/references";

export async function GET() {
  const user = await currentUser();
  if (!user) redirect("/office/login");
  if (user.mustSetCode || levelOf(user, "references") < 1) redirect("/office");
  return new Response(referencesCsv(user), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="reference-numbers-${today()}.csv"`, "Cache-Control": "private, no-store" } });
}
