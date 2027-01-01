import Link from "next/link";
import { box, pageTitle, plain } from "@/components/admin/styles";
import { State } from "@/components/admin/ui";
import { levelOf, requireUser, usesWebsite } from "@/lib/admin/auth";
import { collections, pages } from "@/lib/cms/schema";
import { ProjectRows } from "@/components/office/projects";
import { Moment } from "@/components/office/amber-says";
import Clock from "@/components/office/clock";
import CheckIn from "@/components/office/check-in";
import { amberPieces } from "@/lib/amber/draw";
import { festivalNow, festivalsToCheck, iconOf } from "@/lib/festivals/show";
import { birthdays, keepsAttendance, now, todayOf, waitingLeaves, whoIsHere } from "@/lib/office/team";
import { getPageRow, listItems, pageChanged, stateOf } from "@/lib/cms/store";
import { announcements } from "@/lib/office/records";
import { EntryLine } from "@/components/office/calendar";
import { money, monthName } from "@/components/office/time";
import { entries, sortEntries } from "@/lib/office/calendar";
import { googleEntries } from "@/lib/office/google";
import { finishedToday, homeToday, myPhone, strict } from "@/lib/office/door";
import { listProjects, myTasks } from "@/lib/office/projects";
import { moneyByMonth, outstanding } from "@/lib/office/reports";

export const metadata = { title: "Start" };

const dateOf = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const tile = `${box} block px-5 py-4 transition-colors hover:border-gold`;
const number = "mt-1 block text-[26px] font-light leading-tight text-label tabular-nums";

export default async function StartPage() {
  const festival = festivalNow();
  const user = await requireUser();
  const mine = collections.filter((c) => levelOf(user, c.key as "articles"));
  const items = mine.flatMap((c) => listItems(c.key).map((i) => ({ href: `/office/website/${c.key}/${i.id}`, name: String(i.draft[c.title]), kind: c.one, state: stateOf(i), review: i.review, at: i.updatedAt, by: i.updatedBy })));
  const pageRows = pages.filter((p) => levelOf(user, p.section)).flatMap((p) => { const r = getPageRow(p.key); return r ? [{ href: `/office/website/pages/${p.key}`, name: p.label, kind: "page", state: pageChanged(r) ? ("changed" as const) : ("live" as const), review: r.review, at: r.updatedAt, by: r.updatedBy }] : []; });
  const open = [...items, ...pageRows].filter((i) => i.state !== "live" || i.review).sort((a, b) => Number(b.review) - Number(a.review) || b.at - a.at).slice(0, 12);
  const website = usesWebsite(user);
  const row = todayOf(user);
  const waiting = levelOf(user, "team") ? waitingLeaves(user) : 0;
  const patro = levelOf(user, "pages") >= 2 ? festivalsToCheck() : 0;
  const cake = birthdays(now().day);
  const notes = announcements(user);
  const { day } = now();
  const agenda = sortEntries([...entries(user, day, day), ...(await googleEntries(user.id, day, day))]).filter((e) => e.kind !== "task");
  const tasks = myTasks(user).map((t) => ({ key: `t${t.id}`, kind: "task" as const, day: t.due, start: "", finish: "", title: t.title, more: [t.project || "Office task", t.due && !t.late && (t.due === day ? "today" : dateOf(t.due))].filter(Boolean).join(" · "), href: t.projectId ? `/office/projects/${t.projectId}?task=${t.id}` : `/office/tasks?task=${t.id}`, late: t.late }));
  // Only for the owners, and for roles that may see the company numbers
  const owner = user.admin || levelOf(user, "overview") >= 1;
  const sums = owner ? moneyByMonth(user, day.slice(0, 4))?.months[Number(day.slice(5, 7)) - 1] : undefined;
  const unpaid = owner ? outstanding(user) : [];
  const running = owner ? listProjects(user).filter((p) => p.status !== "Done") : [];
  const troubled = running.filter((p) => p.isLate || p.late > 0);
  const team = owner && levelOf(user, "team") >= 2 ? whoIsHere(user) : [];
  const here = team.filter((t) => t.came);
  const news = mine.filter((c) => ["articles", "projects", "products", "jobs", "testimonials"].includes(c.key));
  return (
    <div className="mx-auto max-w-[1100px]">
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4"><div className="min-w-0 max-w-[560px]">
      <h1 className={pageTitle}>Hi {user.name.split(" ")[0]}</h1>
      <p className="mt-1.5 text-soft">You are signed in as {user.role}.{website && " Nothing changes on the website until it is published."}</p>
      </div><Clock now={Date.now()} /></div>
      {keepsAttendance(user) && <div className="mt-6"><CheckIn today={now().day} row={row ? { came: row.came, went: row.went, place: row.place } : null} door={strict() ? { phone: await myPhone(user), home: homeToday(user), finished: finishedToday(user) } : null} festival={festival && iconOf(festival.key)} amber={festival && amberPieces(festival.key)} /></div>}
      {cake.length > 0 && (
        <section aria-label="Birthday" className={`mt-6 grid gap-3 ${cake.length > 1 ? "md:grid-cols-2" : ""}`}>
          {cake.map((p) => <Moment key={p.id} pose="birthday" title={`Happy birthday, ${p.name.split(" ")[0]}!`} text={p.id === user.id ? "Amber brought a cake for you. Share it with the office." : "Amber brought a cake. It is for the whole office."}>{p.id !== user.id && p.email && <a href={levelOf(user, "email") >= 1 ? `/office/email/new?to=${encodeURIComponent(p.email)}&subject=${encodeURIComponent("Happy birthday!")}` : `mailto:${p.email}?subject=Happy%20birthday!`} className={plain}>Send a wish</a>}</Moment>)}
        </section>
      )}
      {waiting > 0 && <Link href="/office/leave" className={`${box} mt-3 block px-5 py-4 transition-colors hover:border-gold`}><b className="font-semibold text-label">{waiting}</b> leave {waiting === 1 ? "request is" : "requests are"} waiting for an answer</Link>}
      {patro > 0 && <Link href="/office/festivals" className={`${box} mt-3 block px-5 py-4 transition-colors hover:border-gold`}><b className="font-semibold text-label">{patro}</b> festival {patro === 1 ? "date" : "dates"} to compare with the patro</Link>}
      {owner && (
        <section aria-label="The company" className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {sums && <Link href="/office/reports" className={tile}><span className="text-[13.5px] text-soft">Received in {monthName(day.slice(0, 7)).split(" ")[0]}</span><span className={number}>Rs {money(sums.received).replace(/\.00$/, "")}</span><span className="text-[13px] text-soft">Invoiced Rs {money(sums.invoiced).replace(/\.00$/, "")}</span></Link>}
          {levelOf(user, "money") > 0 && <Link href="/office/invoices" className={tile}><span className="text-[13.5px] text-soft">Not paid yet</span><span className={number}>Rs {money(unpaid.reduce((t, i) => t + i.balance, 0)).replace(/\.00$/, "")}</span><span className="text-[13px] text-soft">{unpaid.length} {unpaid.length === 1 ? "invoice" : "invoices"}{unpaid.some((i) => i.due && i.due < day) && <span className="text-red-500">, {unpaid.filter((i) => i.due && i.due < day).length} late</span>}</span></Link>}
          <Link href="/office/projects" className={tile}><span className="text-[13.5px] text-soft">Open projects</span><span className={number}>{running.length}</span><span className={`text-[13px] ${troubled.length ? "text-red-500" : "text-soft"}`}>{troubled.length ? `${troubled.length} with something late` : "Nothing late"}</span></Link>
          {team.length > 0 && <Link href="/office/attendance" className={tile}><span className="text-[13.5px] text-soft">Working today</span><span className={number}>{here.length} of {team.length}</span><span className="text-[13px] text-soft">{here.filter((t) => t.home).length} from home, {team.filter((t) => t.state === "leave").length} on leave</span></Link>}
        </section>
      )}
      <div className="mt-8 grid items-start gap-6 lg:grid-cols-2">
        <section>
          <div className="mb-3 flex items-baseline justify-between"><h2 className="text-[18px] font-semibold">Today</h2><Link href="/office/calendar" className="text-[14px] text-soft hover:text-label">Calendar</Link></div>
          <div className={`${box} divide-y divide-ink/10`}>{agenda.map((e) => <EntryLine key={e.key} entry={e} />)}{!agenda.length && <p className="px-5 py-8 text-center text-soft">No meetings today.</p>}</div>
        </section>
        <section>
          <div className="mb-3 flex items-baseline justify-between"><h2 className="text-[18px] font-semibold">My tasks</h2><Link href="/office/tasks" className="text-[14px] text-soft hover:text-label">{tasks.length > 6 ? `All ${tasks.length}` : "All tasks"}</Link></div>
          <div className={`${box} divide-y divide-ink/10`}>{tasks.slice(0, 6).map((t) => <EntryLine key={t.key} entry={t} />)}{!tasks.length && <p className="px-5 py-8 text-center text-soft">You have no open tasks.</p>}</div>
        </section>
      </div>
      {troubled.length > 0 && <section className="mt-8"><h2 className="mb-3 text-[18px] font-semibold">Projects with something late</h2><ProjectRows projects={troubled.slice(0, 5)} /></section>}
      <div className="mt-8 flex flex-wrap gap-2.5">
        {levelOf(user, "references") > 0 && <Link href="/office/references" className={plain}>Reference numbers</Link>}
        {levelOf(user, "downloads") > 0 && <Link href="/office/downloads" className={plain}>Downloads</Link>}
        {news.map((c) => <Link key={c.key} href={`/office/website/${c.key}/new`} className={plain}>New {c.key === "projects" ? "portfolio project" : c.one}</Link>)}
      </div>
      {notes.length > 0 && (
        <>
          <h2 className="mb-3 mt-10 text-[18px] font-semibold">Announcements</h2>
          <ul className="grid gap-3">
            {notes.map((n) => <li key={n.id} className={`${box} px-5 py-4`}><p className="font-medium">{n.title}{n.data.pinned === "Yes" && <span className="ml-2 text-[12px] font-normal text-label">Pinned</span>}</p><p className="mt-1.5 whitespace-pre-line text-[15px] text-soft">{n.data.body}</p><p className="mt-2 text-[13px] text-soft">{n.department ?? "Everyone"} · {n.by}</p></li>)}
          </ul>
        </>
      )}
      {website && <h2 className="mb-3 mt-10 text-[18px] font-semibold">Not published yet</h2>}
      {!website ? null : open.length ? (
        <ul className={`${box} divide-y divide-ink/10 overflow-hidden`}>
          {open.map((i) => <li key={i.href}><Link href={i.href} className="group flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-3.5"><span className="min-w-0"><span className="block font-medium group-hover:text-label [overflow-wrap:anywhere]">{i.name}</span><span className="text-[13px] capitalize text-soft">{i.kind} · {i.by}</span></span><State state={i.state} review={i.review} /></Link></li>)}
        </ul>
      ) : <p className={`${box} px-5 py-10 text-center text-soft`}>Everything is published.</p>}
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
