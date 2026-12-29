import Link from "next/link";
import { box, pageTitle, plain } from "@/components/admin/styles";
import { MonthPicker, MyMonth, TeamMonth } from "@/components/office/attendance";
import CheckIn from "@/components/office/check-in";
import { festivalNow, iconOf } from "@/lib/festivals/show";
import { clock } from "@/components/office/time";
import { requireUser } from "@/lib/admin/auth";
import { finishedToday, homeToday, myPhone, strict } from "@/lib/office/door";
import { goodMonth, keepsAttendance, myMonth, now, powers, teamMonth, todayOf, whoIsHere } from "@/lib/office/team";

export const metadata = { title: "Attendance" };

export default async function AttendancePage({ searchParams }: { searchParams: Promise<{ m?: string; show?: string }> }) {
  const festival = festivalNow();
  const user = await requireUser("team");
  const { m, show } = await searchParams;
  const ym = goodMonth(m);
  const today = now().day;
  const keeps = keepsAttendance(user);
  const { others } = powers(user);
  const team = others && (show === "team" || !keeps);
  const row = todayOf(user);
  const tab = (on: boolean) => `rounded-[8px] px-4 py-2 text-[14px] font-medium ${on ? "bg-ink/10" : "text-soft hover:text-ink"}`;
  const here = team && ym === today.slice(0, 7) ? whoIsHere(user) : [];
  const groups = ([["At the office", here.filter((p) => p.came && !p.went && !p.home)], ["Working from home", here.filter((p) => p.came && !p.went && p.home)], ["Finished", here.filter((p) => p.went)], ["On leave", here.filter((p) => p.state === "leave")], ["Not in yet", here.filter((p) => p.state === "none")]] as const).filter(([, list]) => list.length);
  return (
    <div className="mx-auto max-w-[1000px]">
      <h1 className={`${pageTitle} mb-6`}>Attendance</h1>
      {keeps && <CheckIn today={today} row={row ? { came: row.came, went: row.went, place: row.place } : null} door={strict() ? { phone: await myPhone(user), home: homeToday(user), finished: finishedToday(user) } : null} festival={festival && iconOf(festival.key)} />}
      <div className="mb-4 mt-8 flex flex-wrap items-center justify-between gap-4">
        {others && keeps ? <nav aria-label="Whose attendance" className="flex gap-1"><Link href={`?m=${ym}`} scroll={false} aria-current={!team || undefined} className={tab(!team)}>Mine</Link><Link href={`?m=${ym}&show=team`} scroll={false} aria-current={team || undefined} className={tab(team)}>Team</Link></nav> : <span />}
        <div className="flex flex-wrap items-center gap-2.5"><MonthPicker ym={ym} latest={today.slice(0, 7)} query={team ? "&show=team" : ""} /><a href={`/office/pdf/attendance?m=${ym}${team ? "&show=team" : ""}`} className={plain}>PDF</a>{team && <a href={`/office/attendance.csv?m=${ym}`} download className={plain}>Excel file</a>}</div>
      </div>
      {team ? (
        <>
          {groups.length > 0 && <div className={`${box} mb-5 grid gap-x-8 gap-y-5 p-5 sm:grid-cols-2 md:p-7 lg:grid-cols-3`}>{groups.map(([title, list]) => <div key={title}><h2 className="text-[13px] font-semibold text-label">{title} · {list.length}</h2><ul className="mt-1.5 space-y-1 text-[14.5px]">{list.map((p) => <li key={p.id}>{p.name}{p.came && <span className="text-[13px] text-soft"> · {clock(p.came)}{p.late && ", late"}</span>}</li>)}</ul></div>)}</div>}
          <TeamMonth list={teamMonth(user, ym)} today={today} />
        </>
      ) : <MyMonth of={myMonth(user, ym)} today={today} />}
    </div>
  );
}
