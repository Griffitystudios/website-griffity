import { redirect } from "next/navigation";
import { currentUser, levelOf } from "@/lib/admin/auth";
import { attendanceCsv, goodMonth, powers } from "@/lib/office/team";

export async function GET(request: Request) {
  const user = await currentUser();
  if (!user) redirect("/office/login");
  if (user.mustSetCode || levelOf(user, "team") < 1 || !powers(user).others) redirect("/office");
  const ym = goodMonth(new URL(request.url).searchParams.get("m"));
  return new Response(attendanceCsv(user, ym), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="attendance-${ym}.csv"`, "Cache-Control": "private, no-store" } });
}
