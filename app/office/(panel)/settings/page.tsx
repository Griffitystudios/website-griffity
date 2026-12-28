import Settings from "@/components/office/settings";
import { requireAdmin } from "@/lib/admin/auth";
import { today } from "@/lib/office/references";
import { getDepartments, getSetting, getTypes } from "@/lib/office/settings";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireAdmin();
  return <Settings paper={getSetting("paper")} vat={getSetting("vat")} codeForAll={getSetting("security").codeForAll} departments={getDepartments()} types={getTypes()} today={today()} />;
}
