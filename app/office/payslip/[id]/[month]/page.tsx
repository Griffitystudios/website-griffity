import { notFound } from "next/navigation";
import PaperFooter from "@/components/office/paper-footer";
import Print from "@/components/office/print";
import { money, monthName } from "@/components/office/time";
import { Wordmark } from "@/components/site/header";
import { requireUser } from "@/lib/admin/auth";
import { getPayslip, inWords, type Named } from "@/lib/office/payroll";
import { getSetting } from "@/lib/office/settings";

export const metadata = { title: "Payslip" };

const date = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const Fact = ({ label, children }: { label: string; children: React.ReactNode }) => <div><p className="paper-label">{label}</p><p>{children === "" ? "–" : children}</p></div>;
const List = ({ title, rows, total, sum }: { title: string; rows: Named[]; total: string; sum: number }) => (
  <section><h2 className="paper-label">{title}</h2>
    <dl className="mt-[6pt]">{rows.map((r) => <div key={r.name} className="flex justify-between gap-[8pt] border-t border-[#e2e5e8] py-[7.2pt]"><dt>{r.name}</dt><dd>{money(r.amount)}</dd></div>)}<div className="flex justify-between border-t border-[#00324d] pt-[9pt] font-semibold"><dt>{total}</dt><dd>{money(sum)}</dd></div></dl>
  </section>
);

/** A4 paper, made after the design in Figma. Printing or saving as PDF leaves out the button. */
export default async function PayslipPage({ params }: { params: Promise<{ id: string; month: string }> }) {
  const user = await requireUser();
  const { id, month } = await params;
  const found = getPayslip(user, Number(id), month);
  if (!found) notFound();
  const { slip: s, paidOn } = found;
  const paper = getSetting("paper");
  const { signer } = getSetting("pay");
  // Lines without an amount are left out, except the ones people look for
  const keep = (rows: Named[], always: number) => rows.filter((r, i) => r.amount || i < always);
  return (
    <div className="paper-screen">
      <div className="paper-tools"><Print pdf={`/office/pdf/payslip?id=${id}&m=${month}`} /></div>
      <main className="paper">
        <header className="flex items-start justify-between"><Wordmark className="text-[14.5pt] leading-none" /><p className="text-right text-[7.5pt] leading-[1.7] text-[#5d676d]"><b className="font-medium text-[#051e2c]">{paper.name}</b><br />{paper.address}{paper.pan && <><br />PAN {paper.pan}</>}</p></header>
        <div className="mt-[38pt] flex items-end justify-between"><h1 className="text-[52pt] font-bold leading-none tracking-[-0.03em]">Payslip</h1><p className="text-right"><span className="paper-label block">Take-home pay</span><span className="text-[16.5pt] font-medium">Rs {money(s.net)}</span></p></div>
        <div className="mt-[22pt] grid grid-cols-[1.9fr_1fr_1fr_1fr] gap-[14pt] border-t border-[#e2e5e8] pt-[12pt]">
          <div><p className="paper-label">Employee</p><p className="text-[10.5pt] font-medium">{s.name}</p><p className="text-[#5d676d]">{[s.position, s.department].filter(Boolean).join(", ")}</p></div>
          <Fact label="Month">{monthName(month)}</Fact><Fact label="Paid on">{paidOn ? date(paidOn) : "Not paid yet"}</Fact><Fact label="Employee no">{s.details.number}</Fact>
        </div>
        <div className="mt-[14pt] grid grid-cols-6 gap-[14pt] border-t border-[#e2e5e8] pt-[11pt]">
          <Fact label="PAN">{s.details.pan}</Fact><Fact label="SSF no">{s.details.ssf}</Fact><Fact label="Bank account">{s.details.account && `•••• ${s.details.account.slice(-4)}`}</Fact><Fact label="Working days">{s.days.working}</Fact><Fact label="Worked">{s.days.worked}</Fact><Fact label="Paid leave">{s.days.paidLeave}</Fact>
        </div>
        <div className="mt-[26pt] grid grid-cols-2 items-start gap-[34pt]"><List title="Earnings" rows={keep(s.earnings, 1)} total="Total earned" sum={s.earned} /><List title="Deductions" rows={keep(s.deductions, 2)} total="Total taken off" sum={s.taken} /></div>
        <div className="mt-[28pt] flex items-start justify-between gap-[20pt] border-t border-[#dba039] pt-[12pt]"><div><p className="text-[12pt] font-semibold">Take-home pay</p><p className="text-[#5d676d]">{inWords(s.net)}</p></div><p className="whitespace-nowrap text-[20pt] font-semibold leading-[1.3]">Rs {money(s.net)}</p></div>
        {s.companySsf > 0 && <p className="mt-[18pt] text-[#5d676d]">Griffity Studios also pays Rs {money(s.companySsf)} into your SSF account for this month. This is not taken from your salary.</p>}
        <div className="mt-auto flex items-end justify-between pb-[20pt] pt-[30pt]"><p className="text-[#5d676d]">Private. Only for the employee named above.<br />Questions? Write to hr@griffitystudios.com</p><div className="w-[170pt] border-t border-[#00324d] pt-[5pt]"><p className="min-h-[13pt] font-medium">{signer}</p><p className="text-[#5d676d]">For {paper.name}</p></div></div>
        <PaperFooter />
      </main>
    </div>
  );
}
