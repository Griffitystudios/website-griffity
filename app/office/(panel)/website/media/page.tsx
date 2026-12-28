import { Library } from "@/components/admin/media-picker";
import { pageTitle } from "@/components/admin/styles";
import { levelOf, requireUser } from "@/lib/admin/auth";

export const metadata = { title: "Pictures and videos" };

export default async function MediaPage() {
  const user = await requireUser("media");
  return (
    <div className="mx-auto max-w-[1180px]">
      <h1 className={pageTitle}>Pictures and videos</h1>
      <p className="mb-6 mt-1.5 max-w-[640px] text-soft">Everything you can use on the website. Large photos are made smaller by themselves. Files that are still used somewhere cannot be deleted.</p>
      <Library canUpload canDelete={levelOf(user, "media") >= 3} />
    </div>
  );
}
