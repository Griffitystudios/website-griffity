import Settings from "@/components/office/settings";
import { requireAdmin } from "@/lib/admin/auth";
import { all } from "@/lib/cms/db";
import { today } from "@/lib/office/references";
import { getDepartments, getSetting, getTypes } from "@/lib/office/settings";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireAdmin();
  return <Settings paper={getSetting("paper")} vat={getSetting("vat")} codeForAll={getSetting("security").codeForAll} departments={getDepartments()} types={getTypes()} people={all<{ id: number; name: string }>("SELECT id, name FROM users WHERE active = 1 ORDER BY name COLLATE NOCASE")} today={today()} />;
}
