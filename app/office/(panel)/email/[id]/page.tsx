import { notFound, redirect } from "next/navigation";
import { Compose, EmailView } from "@/components/office/email";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { listDownloads } from "@/lib/office/downloads";
import { companyCopy, getEmail, ownCopy, writing } from "@/lib/office/emails";

export const metadata = { title: "Email" };

export default async function EmailDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("email");
  if (!ownCopy(user)) redirect("/office/email");
  const email = getEmail(user, Number((await params).id));
  if (!email) notFound();
  // What did not go out can be corrected and sent again
  if (email.mine && ["draft", "failed", "unsure"].includes(email.state)) return <Compose key={email.id} email={email} options={writing(user)} downloads={levelOf(user, "downloads") ? listDownloads(user).map((d) => ({ id: d.id, title: d.title, name: d.file.name, size: d.file.size })) : []} />;
  return <EmailView email={email} copyAt={companyCopy(user)} />;
}
