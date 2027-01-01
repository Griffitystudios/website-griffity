import { AssetList } from "@/components/office/assets";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { listAssets } from "@/lib/office/assets";
import { activePeople } from "@/lib/office/people";
import { getSetting } from "@/lib/office/settings";

export const metadata = { title: "Assets" };

export default async function AssetsPage() {
  const user = await requireUser("records");
  return <AssetList assets={listAssets(user)} names={activePeople().map((p) => p.name)} admin={user.admin} canAdd={user.department !== null || levelOf(user, "records") >= 2} phone={getSetting("paper").phones.split(",")[0].trim()} test={process.env.NEXT_PUBLIC_SITE_ENV === "test"} />;
}
