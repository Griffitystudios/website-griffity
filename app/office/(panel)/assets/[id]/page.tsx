import { notFound } from "next/navigation";
import { AssetPage } from "@/components/office/assets";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { getAsset } from "@/lib/office/assets";
import { activePeople } from "@/lib/office/people";
import { getSetting } from "@/lib/office/settings";
import { squares } from "@/lib/office/stickers";

export const metadata = { title: "Asset" };

export default async function OneAssetPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("records");
  const found = getAsset(user, Number((await params).id));
  if (!found) notFound();
  return <AssetPage asset={found.asset} steps={found.steps} squares={squares(found.asset.link)} names={activePeople().map((p) => p.name)} admin={user.admin} level={levelOf(user, "records")} phone={getSetting("paper").phones.split(",")[0].trim()} test={process.env.NEXT_PUBLIC_SITE_ENV === "test"} />;
}
