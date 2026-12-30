import { docPage } from "@/components/office/doc-page";
import { kindNames } from "@/lib/office/doc-words";

export const metadata = { title: kindNames.minutes.many };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return docPage("minutes", Number((await params).id));
}
