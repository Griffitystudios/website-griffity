import Link from "next/link";
import { box, plain } from "@/components/admin/styles";
import { MonthPicker } from "@/components/office/attendance";
import Payroll, { PayState } from "@/components/office/payroll";
import { money, monthName } from "@/components/office/time";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { getPayMonth, pastMonths, payAccess, payday } from "@/lib/office/payroll";
import { goodMonth, lastDay, now } from "@/lib/office/team";

export const metadata = { title: "Payroll" };

export default async function PayrollPage({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const user = await requireUser("payroll");
  if (payAccess(user) !== "yes") return null;
  const ym = goodMonth((await searchParams).m);
  const today = now().day;
  const past = pastMonths();
  return (
    <>
      <div className="mb-4 flex justify-end gap-2.5"><a href={`/office/pdf/payroll?m=${ym}`} className={plain}>PDF</a><MonthPicker ym={ym} latest={today.slice(0, 7)} /></div>
      <Payroll key={ym} pay={getPayMonth(ym)} payday={payday(ym)} level={levelOf(user, "payroll")} me={user.id} admin={user.admin} unfinished={today <= lastDay(ym)} />
      {past.length > 0 && <><h2 className="mb-3 mt-10 text-[18px] font-semibold">Approved months</h2><ul className={`${box} divide-y divide-ink/10 overflow-hidden`}>{past.map((p) => <li key={p.month}><Link href={`?m=${p.month}`} className="group flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-3.5"><span><span className="block font-medium group-hover:text-label">{monthName(p.month)}</span><PayState state={p.state} /></span><span className="text-right tabular-nums">Rs {money(p.net)}<span className="block text-[13px] text-soft">{p.people} {p.people === 1 ? "person" : "people"} · cost Rs {money(p.cost)}</span></span></Link></li>)}</ul></>}
    </>
  );
}
