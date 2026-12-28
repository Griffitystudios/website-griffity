import { RecordList } from "@/components/office/records";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { listRecords } from "@/lib/office/records";

export const metadata = { title: "Assets" };

export default async function AssetsPage() {
  const user = await requireUser("records");
  return <RecordList kind="asset" rows={listRecords(user, "asset")} level={levelOf(user, "records")} hasDepartment={user.department !== null} />;
}
