import { headers } from "next/headers";
import Downloads from "@/components/office/downloads";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { listDownloads, MAX_MB } from "@/lib/office/downloads";
import { getDepartments } from "@/lib/office/settings";

export const metadata = { title: "Downloads" };

export default async function DownloadsPage() {
  const user = await requireUser("downloads");
  const h = await headers();
  const site = process.env.SITE_URL?.replace(/\/$/, "") || `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  return <Downloads list={listDownloads(user)} departments={getDepartments().map(({ id, name }) => ({ id, name }))} level={levelOf(user, "downloads")} maxMb={MAX_MB} site={site} />;
}
