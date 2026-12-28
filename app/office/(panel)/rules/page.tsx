import Rules from "@/components/office/rules";
import { requireUser } from "@/lib/admin/auth";
import { getSetting } from "@/lib/office/settings";
import { getHolidays, getKinds, now } from "@/lib/office/team";

export const metadata = { title: "Work rules" };

export default async function RulesPage() {
  await requireUser("team", 3);
  return <Rules hours={getSetting("hours")} kinds={getKinds()} holidays={getHolidays()} today={now().day} />;
}
