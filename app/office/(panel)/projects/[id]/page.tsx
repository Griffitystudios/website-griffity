import { notFound } from "next/navigation";
import ProjectPage from "@/components/office/project";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { activePeople } from "@/lib/office/people";
import { getHistory, getProject, listMilestones, projectComments, projectFiles, projectTasks, runs } from "@/lib/office/projects";
import { listClients } from "@/lib/office/work";

export const metadata = { title: "Project" };

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string; task?: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const { tab = "", task } = await searchParams;
  const project = getProject(user, Number(id));
  if (!project) notFound();
  const clients = listClients(user).map((c) => ({ id: c.id, name: c.name }));
  return <ProjectPage key={`${project.id}-${task ?? ""}`} project={project} tasks={projectTasks(project.id)} milestones={listMilestones(project.id)} comments={projectComments(project.id)} files={projectFiles(project.id)} history={tab === "history" ? getHistory(project.id) : []} people={activePeople()} clients={clients.some((c) => c.id === project.clientId) ? clients : [{ id: project.clientId, name: project.client }, ...clients]} me={user.id} runs={runs(user, project)} level={levelOf(user, "work")} tab={["plan", "files", "talk", "history"].includes(tab) ? tab : ""} openTask={Number(task) || null} />;
}
