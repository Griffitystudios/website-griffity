import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/admin/auth";
import { kindNames, type Kind } from "@/lib/office/doc-words";
import { docTools, getDoc } from "@/lib/office/docs";
import DocScreen from "./doc";

/** The same screen for letters, minutes and board papers. Each has its own address, so the menu shows where you are. */
export async function docPage(kind: Kind | null, id: number) {
  const user = await requireUser();
  const doc = getDoc(user, id);
  if (!doc) notFound();
  if (doc.kind !== kind) redirect(`${kindNames[doc.kind].href}/${doc.id}`);
  // The screen starts again when it was finished, or when someone else saved it
  return <DocScreen key={`${doc.id}-${doc.state}`} doc={doc} tools={docTools(user, doc)} me={user.id} />;
}
