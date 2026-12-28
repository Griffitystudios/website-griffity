import { redirect } from "next/navigation";
import { box, gold, pageTitle } from "@/components/admin/styles";
import Tabs from "@/components/office/tabs";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { payAccess } from "@/lib/office/payroll";

export default async function PayrollLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const access = payAccess(user);
  if (access === "no") redirect("/office");
  const level = levelOf(user, "payroll");
  return (
    <div className="mx-auto max-w-[1000px]">
      <h1 className={`${pageTitle} mb-5`}>Payroll</h1>
      {access === "code" ? (
        <div className={`${box} max-w-[560px] p-5 md:p-7`}><h2 className="text-[18px] font-semibold">Turn on your phone code first</h2><p className="mb-5 mt-1.5 text-soft">Salaries are private. A password alone is not enough to open them.</p><a href="/office/account" className={gold}>Open my account</a></div>
      ) : <><Tabs label="Payroll" links={[["/office/payroll", "Months"], ["/office/payroll/salaries", "Salaries"], ...(level >= 3 ? [["/office/payroll/rules", "Payroll rules"] as [string, string]] : [])]} />{children}</>}
    </div>
  );
}
