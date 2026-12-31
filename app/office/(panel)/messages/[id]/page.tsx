import { InboxItemPage } from "@/components/office/inbox-page";

export const metadata = { title: "Website messages" };
export default function MessagesItemPage({ params }: { params: Promise<{ id: string }> }) {
  return <InboxItemPage kind="message" params={params} />;
}
