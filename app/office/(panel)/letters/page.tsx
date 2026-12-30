import { redirect } from "next/navigation";
import Docs from "@/components/office/docs";
import { requireUser } from "@/lib/admin/auth";
import { kindNames } from "@/lib/office/doc-words";
import { listDocs, mayMake, mayOpen, startsFor } from "@/lib/office/docs";
import { today } from "@/lib/office/references";

export const metadata = { title: kindNames.letter.many };

export default async function Page() {
  const user = await requireUser();
  if (!mayOpen(user, "letter")) redirect("/office");
  return <Docs kind="letter" list={listDocs(user, "letter")} mayMake={mayMake(user, "letter")} today={today()} starts={startsFor(user)} />;
}
