import { VendorList } from "@/components/office/money";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { listVendors } from "@/lib/office/money";

export const metadata = { title: "Vendors" };

export default async function VendorsPage() {
  const user = await requireUser("money");
  return <VendorList vendors={listVendors(user)} level={levelOf(user, "money")} />;
}
