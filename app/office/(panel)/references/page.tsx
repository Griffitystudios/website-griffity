import References from "@/components/office/references";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { listReferences, today } from "@/lib/office/references";
import { getDepartments, getTypes } from "@/lib/office/settings";

export const metadata = { title: "Reference numbers" };

export default async function ReferencesPage() {
  const user = await requireUser("references");
  const level = levelOf(user, "references");
  const departments = getDepartments().filter((d) => d.active && (level >= 2 || d.id === user.department));
  return <References list={listReferences(user)} departments={departments} types={getTypes().filter((t) => t.active)} mine={user.department} me={user.id} level={level} today={today()} />;
}
