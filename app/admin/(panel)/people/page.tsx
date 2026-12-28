import People from "@/components/admin/people";
import { requireAdmin } from "@/lib/admin/auth";
import { all } from "@/lib/cms/db";

export const metadata = { title: "People" };

export default async function PeoplePage() {
  const me = await requireAdmin();
  const people = all<{ id: number; name: string; email: string; role: number; active: number; ready: number; seen: number | null }>("SELECT id, name, email, role_id AS role, active, password IS NOT NULL AS ready, last_seen AS seen FROM users ORDER BY active DESC, name COLLATE NOCASE");
  const roles = all<{ id: number; name: string; about: string }>("SELECT id, name, about FROM roles ORDER BY admin DESC, id");
  return <People me={me.id} people={people.map((p) => ({ ...p, active: p.active === 1, ready: p.ready === 1 }))} roles={roles} />;
}
