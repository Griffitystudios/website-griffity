import { RecordList } from "@/components/office/records";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { listRecords } from "@/lib/office/records";

export const metadata = { title: "Procedures" };

export default async function ProceduresPage() {
  const user = await requireUser("records");
  return <RecordList kind="sop" rows={listRecords(user, "sop")} level={levelOf(user, "records")} hasDepartment={user.department !== null} />;
}
