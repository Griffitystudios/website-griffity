import { docPage } from "@/components/office/doc-page";

/** The address in notifications */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return docPage(null, Number((await params).id));
}
