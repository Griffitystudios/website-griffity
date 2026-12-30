import { InvoiceList } from "@/components/office/money";
import { plainMoney } from "@/components/office/time";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { listInvoices, openInvoices } from "@/lib/office/money";
import { getQuote } from "@/lib/office/quotes";
import { hasSignature } from "@/lib/office/sign";
import { clientOptions } from "@/lib/office/work";

export const metadata = { title: "Invoices" };

export default async function InvoicesPage({ searchParams }: { searchParams: Promise<{ quote?: string }> }) {
  const user = await requireUser("money");
  const { quote } = await searchParams;
  // An accepted quotation fills in the form
  const q = Number(quote) ? getQuote(user, Number(quote))?.quote : undefined;
  const from = q && q.cancelled === null && !q.invoice ? { id: q.id, number: q.number, client: q.clientId, currency: q.currency, off: q.off ? { discount: q.off, discountAs: "percent" as const } : { discount: plainMoney(q.discount), discountAs: "amount" as const }, rows: q.lines.map((l) => ({ description: l.description, detail: l.detail ?? "", qty: String(l.qty), rate: plainMoney(l.rate) })) } : null;
  return <InvoiceList key={from?.id ?? 0} from={from} invoices={listInvoices(user)} open={openInvoices(user)} clients={clientOptions(user)} hasDepartment={user.department !== null} level={levelOf(user, "money")} signature={hasSignature(user)} />;
}
