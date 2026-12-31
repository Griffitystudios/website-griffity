import { pageTitle } from "@/components/admin/styles";
import { EmailHome, EmailSetup } from "@/components/office/email-list";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { listEmails, ownCopy, waitingCopy, writing } from "@/lib/office/emails";

export const metadata = { title: "Email" };

export default async function EmailPage({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string; page?: string; change?: string }> }) {
  const user = await requireUser("email");
  const copy = ownCopy(user), waiting = waitingCopy(user);
  if (!copy) return <div className="mx-auto max-w-[1100px]"><h1 className={`${pageTitle} mb-6`}>Email</h1><EmailSetup address="" waiting={waiting} suggested={/@(.+\.)?griffitystudios\.com$/i.test(user.email) ? "" : user.email} /></div>;
  const q = await searchParams;
  const others = levelOf(user, "email") >= 2;
  const tab = (["sent", "drafts", "templates", ...(others ? ["all"] : [])] as ("sent" | "all" | "drafts" | "templates")[]).find((t) => t === q.tab) ?? "sent";
  const page = Math.min(1000, Math.max(1, Math.floor(Number(q.page)) || 1));
  const search = String(q.q ?? "").slice(0, 100);
  const { list, more } = tab === "templates" ? { list: [], more: false } : listEmails(user, { drafts: tab === "drafts", others: tab === "all", search, page });
  return <EmailHome key={tab} change={q.change === "1"} tab={tab} list={list} more={more} page={page} search={search} others={others} copy={copy} waiting={waiting} templates={writing(user).templates.map(({ id, name, subject, mine }) => ({ id, name, subject, mine }))} />;
}
