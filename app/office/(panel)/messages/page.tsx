import { InboxListPage } from "@/components/office/inbox-page";

export const metadata = { title: "Website messages" };
export default function MessagesPage({ searchParams }: { searchParams: Promise<{ state?: string; q?: string; page?: string }> }) {
  return <InboxListPage kind="message" search={searchParams} />;
}
