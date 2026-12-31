import { InboxListPage } from "@/components/office/inbox-page";

export const metadata = { title: "Job applications" };
export default function ApplicationsPage({ searchParams }: { searchParams: Promise<{ state?: string; q?: string; page?: string }> }) {
  return <InboxListPage kind="application" search={searchParams} />;
}
