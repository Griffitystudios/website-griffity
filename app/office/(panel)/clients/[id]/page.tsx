import { notFound } from "next/navigation";
import { PortalPanel } from "@/components/office/portal-panel";
import { portalAccountFor } from "@/lib/office/portal";
import { ClientDetail } from "@/components/office/work";
import { levelOf, requireUser } from "@/lib/admin/auth";
import Link from "next/link";
import { plain } from "@/components/admin/styles";
import { EmailRows } from "@/components/office/email-list";
import { emailsOfClient } from "@/lib/office/emails";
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
  const emails = emailsOfClient(user, client.id);
  return (
    <>
      <ClientDetail client={client} people={activePeople()} me={user.id} projects={listProjects(user, { client: client.id })} departments={getDepartments().filter((d) => d.active)} level={level} statement={levelOf(user, "money") >= 2 || (levelOf(user, "money") === 1 && client.departmentId === user.department)} />
      {levelOf(user, "email") > 0 && <section className="mx-auto mt-8 max-w-[1100px]"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="text-[20px] font-semibold">Emails</h2>{client.email && <Link href={`/office/email/new?to=${encodeURIComponent(client.email)}`} className={plain}>Write an email</Link>}</div>{emails.length ? <EmailRows list={emails} /> : <p className="text-soft">No emails to this client yet.</p>}</section>}
      {level >= 2 && <div className="mx-auto mt-8 max-w-[1100px]"><PortalPanel clientId={client.id} account={portalAccountFor(user, client.id)} /></div>}
    </>
  );
}
