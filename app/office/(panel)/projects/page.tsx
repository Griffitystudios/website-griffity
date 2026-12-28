import { ProjectList } from "@/components/office/work";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { listClients, listProjects } from "@/lib/office/work";

export const metadata = { title: "Projects" };

export default async function ProjectsPage() {
  const user = await requireUser("work");
  const clients = listClients(user).map((c) => ({ id: c.id, name: c.name }));
  return <ProjectList projects={listProjects(user)} clients={clients} level={levelOf(user, "work")} />;
}
