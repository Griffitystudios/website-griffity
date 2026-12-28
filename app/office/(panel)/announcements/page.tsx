import { RecordList } from "@/components/office/records";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { listRecords } from "@/lib/office/records";

export const metadata = { title: "Announcements" };

export default async function AnnouncementsPage() {
  const user = await requireUser("records");
  return <RecordList kind="announcement" rows={listRecords(user, "announcement")} level={levelOf(user, "records")} hasDepartment={user.department !== null} />;
}
