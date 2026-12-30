import { notFound } from "next/navigation";
import { InvoiceDetail } from "@/components/office/money";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { getInvoice } from "@/lib/office/money";
import { listSent, sendOptions } from "@/lib/office/send";

export const metadata = { title: "Invoice" };

export default async function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("money");
  const { id } = await params;
  const found = getInvoice(user, Number(id));
  if (!found) notFound();
  return <InvoiceDetail key={found.invoice.paid} invoice={found.invoice} lines={found.lines} payments={found.payments} client={found.client} bank={found.bank?.id ?? null} sent={listSent(found.invoice.id)} options={sendOptions(user)} level={levelOf(user, "money")} />;
}
