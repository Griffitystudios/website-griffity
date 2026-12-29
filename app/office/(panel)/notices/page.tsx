import Notices from "@/components/office/notices";
import { requireUser } from "@/lib/admin/auth";
import { listNotices } from "@/lib/office/notices";

export const metadata = { title: "Notifications" };

export default async function NoticesPage() {
  return <Notices list={listNotices((await requireUser()).id)} />;
}
