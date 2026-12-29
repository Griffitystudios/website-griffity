import Link from "next/link";
import { notFound } from "next/navigation";
import ItemList from "@/components/admin/item-list";
import { gold, pageTitle } from "@/components/admin/styles";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { getCollection, type SectionKey } from "@/lib/cms/schema";
import { listItems, stateOf } from "@/lib/cms/store";
import { showDate } from "@/lib/content";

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
        start={items.map((i) => ({ id: i.id, title: str(i.draft[c.title]), subtitle: c.subtitle ? str(i.draft[c.subtitle]) : "", image: c.image ? str(i.draft[c.image]) : "", state: stateOf(i), review: i.review, at: i.updatedAt, by: i.updatedBy, ...(c.order === "date" && i.draft.date ? { date: showDate(str(i.draft.date)), later: str(i.draft.date) > today } : {}), ...(c.fields.some((f) => f.name === "home") ? { home: (i.live ?? i.draft).home === true } : {}) }))}
      />
    </div>
  );
}
