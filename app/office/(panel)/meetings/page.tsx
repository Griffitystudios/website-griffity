import { RecordList } from "@/components/office/records";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { listRecords } from "@/lib/office/records";

export const metadata = { title: "Meetings" };

export default async function MeetingsPage() {
  const user = await requireUser("records");
  return <RecordList kind="meeting" rows={listRecords(user, "meeting")} level={levelOf(user, "records")} hasDepartment={user.department !== null} />;
}
