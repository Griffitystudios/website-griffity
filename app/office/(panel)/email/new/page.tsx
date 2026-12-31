import { redirect } from "next/navigation";
import { Compose } from "@/components/office/email";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { listDownloads } from "@/lib/office/downloads";
import { ownCopy, writing } from "@/lib/office/emails";

export const metadata = { title: "Write an email" };

export default async function NewEmailPage({ searchParams }: { searchParams: Promise<{ to?: string; template?: string; subject?: string }> }) {
  const user = await requireUser("email");
  if (!ownCopy(user)) redirect("/office/email");
  const { to, template, subject } = await searchParams;
  const options = writing(user);
  const t = options.templates.find((x) => x.id === Number(template));
  return <Compose email={null} start={{ to: String(to ?? "").slice(0, 500), subject: t?.subject ?? String(subject ?? "").slice(0, 200), html: t?.html }} options={options} downloads={levelOf(user, "downloads") ? listDownloads(user).map((d) => ({ id: d.id, title: d.title, name: d.file.name, size: d.file.size })) : []} />;
}
