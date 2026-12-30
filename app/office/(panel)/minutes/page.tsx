import { redirect } from "next/navigation";
import Docs from "@/components/office/docs";
import { requireUser } from "@/lib/admin/auth";
import { kindNames } from "@/lib/office/doc-words";
import { listDocs, mayMake, mayOpen } from "@/lib/office/docs";
import { today } from "@/lib/office/references";

export const metadata = { title: kindNames.minutes.many };

export default async function Page() {
  const user = await requireUser();
  if (!mayOpen(user, "minutes")) redirect("/office");
  return <Docs kind="minutes" list={listDocs(user, "minutes")} mayMake={mayMake(user, "minutes")} today={today()} />;
}
