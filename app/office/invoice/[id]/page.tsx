import { notFound } from "next/navigation";
import PaperFooter from "@/components/office/paper-footer";
import Print from "@/components/office/print";
import { money } from "@/components/office/time";
import { Wordmark } from "@/components/site/header";
import { requireUser } from "@/lib/admin/auth";
import { getInvoice, VAT_RATE } from "@/lib/office/money";
import { inWords } from "@/lib/office/payroll";

export const metadata = { title: "Invoice" };

const date = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** An invoice on A4 paper. Printing or saving as PDF leaves out the button. */
export default async function InvoicePaper({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("money");
  const { id } = await params;
  const found = getInvoice(user, Number(id));
  if (!found) notFound();
  const { invoice: inv, lines, payments, client, paper } = found;
  const paid = inv.paid;
  const balance = inv.total - paid;
  const title = inv.vatOn ? "Tax invoice" : "Invoice";
  return (
    <div className="paper-screen">
      <div className="paper-tools"><Print pdf={`/office/pdf/invoice?id=${inv.id}`} />{inv.cancelled !== null && <p className="mt-3 text-[14px] text-red-600">Cancelled: {inv.cancelled}</p>}</div>
      <main className="paper">
        <header className="flex items-start justify-between"><Wordmark className="text-[14.5pt] leading-none" /><p className="text-right text-[7.5pt] leading-[1.7] text-[#5d676d]"><b className="font-medium text-[#051e2c]">{paper.name}</b><br />{paper.address}{paper.pan && <><br />PAN / VAT {paper.pan}</>}</p></header>
        <div className="mt-[34pt] flex items-start justify-between gap-[20pt]">
          <h1 className="text-[30pt] font-bold leading-[1.1] tracking-[-0.02em]">{title}</h1>
          <p className="whitespace-nowrap text-right text-[9pt] leading-[1.6]"><span className="paper-label block">Invoice no</span><span className="font-medium tabular-nums">{inv.number}</span><span className="paper-label mt-[6pt] block">Date</span>{date(inv.date)}{inv.due && <><span className="paper-label mt-[6pt] block">Due</span>{date(inv.due)}</>}</p>
        </div>
        <div className="mt-[22pt] border-t border-[#e2e5e8] pt-[11pt] text-[10pt] leading-[1.6]"><p className="paper-label">Bill to</p><p className="font-medium">{inv.client}</p>{client.contact && <p>{client.contact}</p>}{client.address && <p className="text-[#5d676d]">{client.address}</p>}{client.pan && <p className="text-[#5d676d]">PAN / VAT {client.pan}</p>}</div>
        <table className="mt-[22pt] w-full border-collapse text-[10pt]">
          <thead><tr className="border-b border-[#00324d] text-left text-[8pt] uppercase tracking-[0.06em] text-[#5d676d]"><th className="py-[6pt] font-medium">Description</th><th className="py-[6pt] text-right font-medium">Qty</th><th className="py-[6pt] text-right font-medium">Rate</th><th className="py-[6pt] text-right font-medium">Amount</th></tr></thead>
          <tbody>{lines.map((l, i) => <tr key={i} className="border-b border-[#e2e5e8] align-top"><td className="py-[7pt] pr-[10pt]">{l.description}</td><td className="py-[7pt] text-right tabular-nums">{l.qty}</td><td className="py-[7pt] text-right tabular-nums">{money(l.rate)}</td><td className="py-[7pt] text-right tabular-nums">{money(l.amount)}</td></tr>)}</tbody>
        </table>
        <div className="ml-auto mt-[14pt] w-[230pt] space-y-[5pt] text-[10pt]">
          <div className="flex justify-between"><span>Subtotal</span><span className="tabular-nums">{money(inv.subtotal)}</span></div>
          {inv.vatOn && <div className="flex justify-between"><span>VAT {Math.round(VAT_RATE * 100)}%</span><span className="tabular-nums">{money(inv.vat)}</span></div>}
          <div className="flex justify-between border-t border-[#00324d] pt-[7pt] text-[12pt] font-semibold"><span>Total</span><span className="tabular-nums">Rs {money(inv.total)}</span></div>
          {payments.length > 0 && <div className="flex justify-between text-[#5d676d]"><span>Paid so far</span><span className="tabular-nums">{money(paid)}</span></div>}
          {payments.length > 0 && <div className="flex justify-between font-medium"><span>Balance due</span><span className="tabular-nums">Rs {money(balance)}</span></div>}
        </div>
        <p className="mt-[16pt] text-[9.5pt] text-[#5d676d]">In words: {inWords(inv.total)}</p>
        <p className="mt-[16pt] text-[9.5pt] text-[#5d676d]">Please pay by bank transfer to {paper.bank || "the bank account below"}{paper.account && `, account ${paper.account}`}{paper.accountName && `, in the name of ${paper.accountName}`}.</p>
        <PaperFooter />
      </main>
    </div>
  );
}
