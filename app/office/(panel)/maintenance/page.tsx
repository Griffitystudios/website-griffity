import Maintenance from "@/components/office/maintenance";
import { requireAdmin } from "@/lib/admin/auth";
import { isClosed, opensAt } from "@/lib/maintenance";
import { today } from "@/lib/office/references";
import { getSetting } from "@/lib/office/settings";

export const metadata = { title: "Maintenance" };

export default async function MaintenancePage() {
  await requireAdmin();
  const state = getSetting("maintenance"), closed = isClosed(state);
  return <Maintenance key={String(closed)} state={state} closed={closed} opens={opensAt(state.until)} today={today()} />;
}
