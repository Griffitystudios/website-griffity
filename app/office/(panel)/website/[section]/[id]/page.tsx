import { notFound } from "next/navigation";
import Editor from "@/components/admin/editor";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { getCollection, type SectionKey } from "@/lib/cms/schema";
import { getItem, listItems, listVersions, stateOf } from "@/lib/cms/store";

type Props = { params: Promise<{ section: string; id: string }>; searchParams: Promise<{ done?: string }> };
export const generateMetadata = async ({ params }: Props) => {
  const { section, id } = await params;
  const c = getCollection(section);
  return { title: c && (id === "new" ? `New ${c.one}` : String(getItem(section, Number(id))?.draft[c.title] ?? c.label)) };
};

export default async function EditPage({ params, searchParams }: Props) {
  const { section, id } = await params;
  const c = getCollection(section);
  if (!c) notFound();
  const user = await requireUser(section as SectionKey);
  const item = id === "new" ? null : getItem(section, Number(id));
  if (!item && id !== "new") notFound();
  const start = item?.draft ?? (section === "articles" ? { date: new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kathmandu" }), author: user.name } : {});
  return (
    <Editor
      key={id}
      back={{ href: `/office/website/${section}`, label: c.label }}
      done={(await searchParams).done}
      heading={c.one} fields={c.fields} start={start} level={levelOf(user, section as SectionKey)}
      extra={{ canUpload: levelOf(user, "media") >= 1, articles: section === "projects" ? listItems("articles").map((a) => ({ slug: a.slug, title: String(a.draft.title) })) : [], cover: { collection: section, id: item?.id ?? 0 } }}
      versions={item ? listVersions(`item:${item.id}`) : []}
      state={item ? stateOf(item) : "draft"} review={item?.review ?? false} seen={item?.updatedAt ?? 0} by={item?.updatedBy ?? user.name}
      target={{ collection: section, id: item?.id ?? null, one: c.one, path: c.path, slug: item?.slug ?? "", titleField: c.title, mine: item?.updatedBy === user.name }}
      preview={c.path ? `${c.path}{slug}` : c.shownOn!}
    />
  );
}
