import Salaries from "@/components/office/salaries";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { listEmployees, payAccess } from "@/lib/office/payroll";
import { now } from "@/lib/office/team";

export const metadata = { title: "Salaries" };

export default async function SalariesPage() {
  const user = await requireUser("payroll");
  if (payAccess(user) !== "yes") return null;
  const today = now().day;
  return <Salaries list={listEmployees()} month={today.slice(0, 7)} today={today} level={levelOf(user, "payroll")} me={user.id} admin={user.admin} />;
}
