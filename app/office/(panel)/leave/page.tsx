import LeavePage from "@/components/office/leave";
import { requireUser } from "@/lib/admin/auth";
import { balances, listLeaves, now, powers } from "@/lib/office/team";

export const metadata = { title: "Leave" };

export default async function Page() {
  const user = await requireUser("team");
  const today = now().day;
  // In December people already plan the next year
  const year = Number(today.slice(0, 4));
  const years = (today.slice(5, 7) === "12" ? [year, year + 1] : [year]).map((y) => ({ year: y, balances: balances(user.id, String(y)) }));
  return <LeavePage years={years} {...listLeaves(user)} approver={powers(user).others} today={today} />;
}
