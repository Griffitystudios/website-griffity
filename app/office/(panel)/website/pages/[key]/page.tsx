import { notFound } from "next/navigation";
import Editor from "@/components/admin/editor";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { getPage } from "@/lib/cms/schema";
import { getPageRow, listVersions, pageChanged } from "@/lib/cms/store";

type Props = { params: Promise<{ key: string }> };
export const generateMetadata = async ({ params }: Props) => ({ title: getPage((await params).key)?.label });

export default async function EditPagePage({ params }: Props) {
  const { key } = await params;
  const page = getPage(key);
  const row = page && getPageRow(key);
  if (!page || !row) notFound();
  const user = await requireUser(page.section);
  return (
    <Editor
      key={key}
      back={{ href: "/office", label: "Start" }}
      heading={page.label} about={page.about} fields={page.fields} start={row.draft} level={levelOf(user, page.section)}
      extra={{ canUpload: levelOf(user, "media") >= 1, articles: [] }}
      versions={listVersions(`page:${key}`)} state={pageChanged(row) ? "changed" : "live"} review={row.review} seen={row.updatedAt} by={row.updatedBy}
      target={{ page: key }} preview={page.path}
    />
  );
}
