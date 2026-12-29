import { box, pageTitle } from "@/components/admin/styles";
import { day } from "@/components/office/dates";
import { money, monthName } from "@/components/office/time";
import { requireUser } from "@/lib/admin/auth";
import { myPayslips } from "@/lib/office/payroll";

export const metadata = { title: "My payslips" };

export default async function MyPayPage() {
  const user = await requireUser();
  const list = myPayslips(user);
  return (
    <div className="mx-auto max-w-[1000px]">
      <h1 className={pageTitle}>My payslips</h1>
      <p className="mb-6 mt-1.5 text-soft">Only you and the people who do payroll can see these.</p>
      {list.length ? <ul className={`${box} divide-y divide-ink/10 overflow-hidden`}>{list.map((p) => <li key={p.month}><a href={`/office/pdf/payslip?id=${user.id}&m=${p.month}`} target="_blank" className="group flex items-center justify-between gap-6 px-5 py-3.5"><span><span className="block font-medium group-hover:text-label">{monthName(p.month)}</span><span className="text-[13px] text-soft">Paid on {day(p.paidOn)}</span></span><span className="tabular-nums">Rs {money(p.net)}</span></a></li>)}</ul> : <p className={`${box} px-5 py-10 text-center text-soft`}>No payslips yet. They appear here when your salary is paid.</p>}
    </div>
  );
}
