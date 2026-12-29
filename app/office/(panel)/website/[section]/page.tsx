import Link from "next/link";
import { notFound } from "next/navigation";
import ItemList from "@/components/admin/item-list";
import { gold, pageTitle } from "@/components/admin/styles";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { getCollection, type Collection, type SectionKey } from "@/lib/cms/schema";
import { listItems, stateOf, type Item } from "@/lib/cms/store";
import { coversOf, specOf } from "@/lib/covers/spec";
import { showDate } from "@/lib/content";

/** The picture in the list: the one that draws itself, or the chosen one */
const pictureOf = (c: Collection, i: Item) => {
  const spec = specOf(c.key, i.id, i.draft);
  if (spec) return coversOf(spec, i.id)[spec.kind === "article" ? "list" : "small"].src;
  return c.image && typeof i.draft[c.image] === "string" ? (i.draft[c.image] as string) : "";
};

type Props = { params: Promise<{ section: string }> };
export const generateMetadata = async ({ params }: Props) => ({ title: getCollection((await params).section)?.label });

export default async function ListPage({ params }: Props) {
  const { section } = await params;
  const c = getCollection(section);
  if (!c) notFound();
  const user = await requireUser(section as SectionKey);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kathmandu" });
  const items = listItems(section);
  if (c.order === "date") items.sort((a, b) => String(b.draft.date).localeCompare(String(a.draft.date)) || b.id - a.id);
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  return (
    <div className="mx-auto max-w-[1000px]">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div><h1 className={pageTitle}>{c.label}</h1><p className="mt-1.5 max-w-[620px] text-soft">{c.about}</p></div>
        <Link href={`/office/website/${section}/new`} className={gold}>New {c.one}</Link>
      </div>
      <ItemList
        key={section} collection={section} canOrder={c.order === "manual" && levelOf(user, section as SectionKey) >= 2}
        start={items.map((i) => ({ id: i.id, title: str(i.draft[c.title]), subtitle: c.subtitle ? str(i.draft[c.subtitle]) : "", image: pictureOf(c, i), state: stateOf(i), review: i.review, at: i.updatedAt, by: i.updatedBy, ...(c.order === "date" && i.draft.date ? { date: showDate(str(i.draft.date)), later: str(i.draft.date) > today } : {}), ...(c.fields.some((f) => f.name === "home") ? { home: (i.live ?? i.draft).home === true } : {}) }))}
      />
    </div>
  );
}
