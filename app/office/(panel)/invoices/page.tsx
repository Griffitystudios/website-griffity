import { InvoiceList } from "@/components/office/money";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { listInvoices } from "@/lib/office/money";
import { clientOptions } from "@/lib/office/work";

export const metadata = { title: "Invoices" };

export default async function InvoicesPage() {
  const user = await requireUser("money");
  return <InvoiceList invoices={listInvoices(user)} clients={clientOptions(user)} hasDepartment={user.department !== null} level={levelOf(user, "money")} />;
}
