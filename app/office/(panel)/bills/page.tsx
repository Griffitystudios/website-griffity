import { BillList } from "@/components/office/money";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { listBills, listVendors } from "@/lib/office/money";

export const metadata = { title: "Bills" };

export default async function BillsPage() {
  const user = await requireUser("money");
  const vendors = listVendors(user).map((v) => ({ id: v.id, name: v.name }));
  return <BillList bills={listBills(user)} vendors={vendors} hasDepartment={user.department !== null} level={levelOf(user, "money")} />;
}
