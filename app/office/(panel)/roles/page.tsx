import Roles from "@/components/admin/roles";
import { requireAdmin } from "@/lib/admin/auth";
import { all } from "@/lib/cms/db";

export const metadata = { title: "Roles" };

export default async function RolesPage() {
  await requireAdmin();
  const roles = all<{ id: number; name: string; about: string; admin: number; permissions: string; people: number }>("SELECT r.*, (SELECT COUNT(*) FROM users u WHERE u.role_id = r.id) AS people FROM roles r ORDER BY admin DESC, id");
  return <Roles roles={roles.map((r) => ({ id: r.id, name: r.name, about: r.about, admin: r.admin === 1, people: r.people, permissions: JSON.parse(r.permissions) }))} />;
}
