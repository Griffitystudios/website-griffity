import Rules from "@/components/office/rules";
import { requireUser } from "@/lib/admin/auth";
import { DoorRules, MachineRules } from "@/components/office/door-rules";
import { address } from "@/lib/office/address";
import { doorView } from "@/lib/office/door";
import { machineView } from "@/lib/office/machine";
import { getSetting } from "@/lib/office/settings";
import { getHolidays, getKinds, now } from "@/lib/office/team";

export const metadata = { title: "Work rules" };

export default async function RulesPage() {
  await requireUser("team", 3);
  return <Rules hours={getSetting("hours")} kinds={getKinds()} holidays={getHolidays()} today={now().day}><DoorRules door={await doorView()} /><MachineRules view={machineView()} server={new URL(address()).hostname} /></Rules>;
}
