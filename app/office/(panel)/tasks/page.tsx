import Tasks from "@/components/office/tasks";
import { requireUser } from "@/lib/admin/auth";
import { activePeople } from "@/lib/office/people";
import { givenTasks, listProjects, myTasks, workload } from "@/lib/office/projects";

export const metadata = { title: "Tasks" };

export default async function TasksPage({ searchParams }: { searchParams: Promise<{ task?: string }> }) {
  const user = await requireUser();
  const { task } = await searchParams;
  return <Tasks key={task ?? ""} mine={myTasks(user)} given={givenTasks(user)} load={workload()} people={activePeople()} projects={listProjects(user).filter((p) => p.status !== "Done").map((p) => ({ id: p.id, name: p.name }))} me={user.id} openTask={Number(task) || null} />;
}
