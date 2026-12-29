import { notFound } from "next/navigation";
import { PortalPanel } from "@/components/office/portal-panel";
import { portalAccountFor } from "@/lib/office/portal";
import { ClientDetail } from "@/components/office/work";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { getClient } from "@/lib/office/work";
import { listProjects } from "@/lib/office/projects";
import { activePeople } from "@/lib/office/people";
import { getDepartments } from "@/lib/office/settings";

export const metadata = { title: "Client" };

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("work");
  const { id } = await params;
  const client = getClient(user, Number(id));
  if (!client) notFound();
  const level = levelOf(user, "work");
  return (
    <>
      <ClientDetail client={client} people={activePeople()} me={user.id} projects={listProjects(user, { client: client.id })} departments={getDepartments().filter((d) => d.active)} level={level} statement={levelOf(user, "money") >= 2 || (levelOf(user, "money") === 1 && client.departmentId === user.department)} />
      {level >= 2 && <div className="mx-auto mt-8 max-w-[1100px]"><PortalPanel clientId={client.id} account={portalAccountFor(user, client.id)} /></div>}
    </>
  );
}
