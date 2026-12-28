import { redirect } from "next/navigation";
import { currentUser } from "@/lib/admin/auth";
import { payAccess, payrollCsv } from "@/lib/office/payroll";
import { goodMonth } from "@/lib/office/team";

export async function GET(request: Request) {
  const user = await currentUser();
  if (!user) redirect("/office/login");
  if (user.mustSetCode || payAccess(user) !== "yes") redirect("/office/payroll");
  const ym = goodMonth(new URL(request.url).searchParams.get("m"));
  return new Response(payrollCsv(ym), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="payroll-${ym}.csv"`, "Cache-Control": "private, no-store" } });
}
