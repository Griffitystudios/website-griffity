import { notFound } from "next/navigation";
import { ClientDetail } from "@/components/office/work";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { getClient, listProjects } from "@/lib/office/work";
import { getDepartments } from "@/lib/office/settings";

export const metadata = { title: "Client" };

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("work");
  const { id } = await params;
  const client = getClient(user, Number(id));
  if (!client) notFound();
  const level = levelOf(user, "work");
  return <ClientDetail client={client} projects={listProjects(user, { client: client.id })} departments={getDepartments().filter((d) => d.active)} level={level} />;
}
