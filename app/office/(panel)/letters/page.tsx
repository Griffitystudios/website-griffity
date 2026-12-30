import { redirect } from "next/navigation";
import Docs from "@/components/office/docs";
import { requireUser } from "@/lib/admin/auth";
import { kindNames } from "@/lib/office/doc-words";
import { listDocs, mayMake, mayOpen } from "@/lib/office/docs";
import { templates } from "@/lib/office/letter-templates";
import { today } from "@/lib/office/references";

export const metadata = { title: kindNames.letter.many };

export default async function Page() {
  const user = await requireUser();
  if (!mayOpen(user, "letter")) redirect("/office");
  return <Docs kind="letter" list={listDocs(user, "letter")} mayMake={mayMake(user, "letter")} today={today()} templates={templates.map(({ key, title, about, fields }) => ({ key, title, about, fields }))} />;
}
