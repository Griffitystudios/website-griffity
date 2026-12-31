import { InboxItemPage } from "@/components/office/inbox-page";

export const metadata = { title: "Job applications" };
export default function ApplicationsItemPage({ params }: { params: Promise<{ id: string }> }) {
  return <InboxItemPage kind="application" params={params} />;
}
