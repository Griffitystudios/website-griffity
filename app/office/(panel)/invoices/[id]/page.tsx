import { notFound } from "next/navigation";
import { InvoiceDetail } from "@/components/office/money";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { getInvoice, openInvoices } from "@/lib/office/money";
import { signsOf } from "@/lib/office/sign";
import { listSent, sendOptions } from "@/lib/office/send";

export const metadata = { title: "Invoice" };

export default async function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("money");
  const { id } = await params;
  const found = getInvoice(user, Number(id));
  if (!found) notFound();
  return <InvoiceDetail key={`${found.invoice.paid}-${found.dues.map((d) => d.id + ":" + d.balance).join()}`} invoice={found.invoice} lines={found.lines} payments={found.payments} client={found.client} dues={found.dues} older={openInvoices(user, found.invoice.clientId).filter((o) => o.id < found.invoice.id && o.currency === found.invoice.currency)} bank={found.bank?.id ?? null} sent={listSent(found.invoice.id)} options={sendOptions(user)} signs={signsOf(user, [found.invoice.id, ...found.payments.map((p) => p.receiptId)])} level={levelOf(user, "money")} />;
}
