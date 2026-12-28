import PayRulesForm from "@/components/office/pay-rules";
import { requireUser } from "@/lib/admin/auth";
import { payAccess } from "@/lib/office/payroll";
import { getSetting } from "@/lib/office/settings";

export const metadata = { title: "Payroll rules" };

export default async function PayRulesPage() {
  const user = await requireUser("payroll", 3);
  return payAccess(user) === "yes" ? <PayRulesForm first={getSetting("pay")} /> : null;
}
