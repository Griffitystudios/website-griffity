import { ProjectList } from "@/components/office/projects";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { activePeople } from "@/lib/office/people";
import { listProjects } from "@/lib/office/projects";
import { listClients } from "@/lib/office/work";

export const metadata = { title: "Projects" };

export default async function ProjectsPage() {
  const user = await requireUser();
  const mine = new Set(listProjects(user, { mine: true }).map((p) => p.id));
  return <ProjectList projects={listProjects(user).map((p) => ({ ...p, mine: mine.has(p.id) }))} clients={listClients(user).map((c) => ({ id: c.id, name: c.name }))} people={activePeople()} me={user.id} mayStart={levelOf(user, "work") >= 1} />;
}
