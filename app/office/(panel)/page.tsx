import Link from "next/link";
import { box, pageTitle, plain } from "@/components/admin/styles";
import { State } from "@/components/admin/ui";
import { levelOf, requireUser, usesWebsite } from "@/lib/admin/auth";
import { collections, pages } from "@/lib/cms/schema";
import CheckIn from "@/components/office/check-in";
import { keepsAttendance, now, todayOf, waitingLeaves } from "@/lib/office/team";
import { getPageRow, listItems, pageChanged, stateOf } from "@/lib/cms/store";
import { announcements } from "@/lib/office/records";

export const metadata = { title: "Start" };

export default async function StartPage() {
  const user = await requireUser();
  const mine = collections.filter((c) => levelOf(user, c.key as "articles"));
  const items = mine.flatMap((c) => listItems(c.key).map((i) => ({ href: `/office/website/${c.key}/${i.id}`, name: String(i.draft[c.title]), kind: c.one, state: stateOf(i), review: i.review, at: i.updatedAt, by: i.updatedBy })));
  const pageRows = pages.filter((p) => levelOf(user, p.section)).flatMap((p) => { const r = getPageRow(p.key); return r ? [{ href: `/office/website/pages/${p.key}`, name: p.label, kind: "page", state: pageChanged(r) ? ("changed" as const) : ("live" as const), review: r.review, at: r.updatedAt, by: r.updatedBy }] : []; });
  const open = [...items, ...pageRows].filter((i) => i.state !== "live" || i.review).sort((a, b) => Number(b.review) - Number(a.review) || b.at - a.at).slice(0, 12);
  const website = usesWebsite(user);
  const row = todayOf(user);
  const waiting = levelOf(user, "team") ? waitingLeaves(user) : 0;
  const notes = announcements(user);
  const news = mine.filter((c) => ["articles", "projects", "jobs", "testimonials"].includes(c.key));
  return (
    <div className="mx-auto max-w-[1000px]">
      <h1 className={pageTitle}>Hi {user.name.split(" ")[0]}</h1>
      <p className="mt-1.5 text-soft">You are signed in as {user.role}.{website && " Nothing changes on the website until it is published."}</p>
      {keepsAttendance(user) && <div className="mt-6"><CheckIn today={now().day} row={row ? { came: row.came, went: row.went, place: row.place } : null} /></div>}
      {waiting > 0 && <Link href="/office/leave" className={`${box} mt-3 block px-5 py-4 transition-colors hover:border-gold`}><b className="font-semibold text-label">{waiting}</b> leave {waiting === 1 ? "request is" : "requests are"} waiting for an answer</Link>}
      <div className="mt-6 flex flex-wrap gap-2.5">
        {levelOf(user, "references") > 0 && <Link href="/office/references" className={plain}>Reference numbers</Link>}
        {levelOf(user, "downloads") > 0 && <Link href="/office/downloads" className={plain}>Downloads</Link>}
        {news.map((c) => <Link key={c.key} href={`/office/website/${c.key}/new`} className={plain}>New {c.one}</Link>)}
      </div>
      {website && <h2 className="mb-3 mt-10 text-[18px] font-semibold">Not published yet</h2>}
      {!website ? null : open.length ? (
        <ul className={`${box} divide-y divide-ink/10 overflow-hidden`}>
          {open.map((i) => <li key={i.href}><Link href={i.href} className="group flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-3.5"><span className="min-w-0"><span className="block font-medium group-hover:text-label [overflow-wrap:anywhere]">{i.name}</span><span className="text-[13px] capitalize text-soft">{i.kind} · {i.by}</span></span><State state={i.state} review={i.review} /></Link></li>)}
        </ul>
      ) : <p className={`${box} px-5 py-10 text-center text-soft`}>Everything is published.</p>}
      {notes.length > 0 && (
        <>
          <h2 className="mb-3 mt-10 text-[18px] font-semibold">Announcements</h2>
          <ul className="grid gap-3">
            {notes.map((n) => <li key={n.id} className={`${box} px-5 py-4`}><p className="font-medium">{n.title}{n.data.pinned === "Yes" && <span className="ml-2 text-[12px] font-normal text-label">Pinned</span>}</p><p className="mt-1.5 whitespace-pre-line text-[15px] text-soft">{n.data.body}</p><p className="mt-2 text-[13px] text-soft">{n.department ?? "Everyone"} · {n.by}</p></li>)}
          </ul>
        </>
      )}
      {mine.length > 0 && (
        <>
          <h2 className="mb-3 mt-10 text-[18px] font-semibold">On the website</h2>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {mine.map((c) => <li key={c.key}><Link href={`/office/website/${c.key}`} className={`${box} block px-5 py-4 transition-colors hover:border-gold`}><span className="block text-[28px] font-light leading-tight text-label">{listItems(c.key).filter((i) => i.live).length}</span><span className="text-[14px]">{c.label}</span></Link></li>)}
          </ul>
        </>
      )}
    </div>
  );
}
