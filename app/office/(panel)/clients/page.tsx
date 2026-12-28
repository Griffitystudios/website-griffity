import { ClientList } from "@/components/office/work";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { listClients } from "@/lib/office/work";
import { getDepartments } from "@/lib/office/settings";

export const metadata = { title: "Clients" };

export default async function ClientsPage() {
  const user = await requireUser("work");
  const level = levelOf(user, "work");
  const departments = getDepartments().filter((d) => d.active && (level >= 2 || d.id === user.department));
  return <ClientList clients={listClients(user)} departments={departments} level={level} hasDepartment={user.department !== null} />;
}
