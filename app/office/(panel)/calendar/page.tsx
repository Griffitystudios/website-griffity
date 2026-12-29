import Calendar from "@/components/office/calendar";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { entries, getMeeting, listMeetings, shift, sortEntries } from "@/lib/office/calendar";
import { googleEntries, googleState } from "@/lib/office/google";
import { activePeople } from "@/lib/office/people";
import { listProjects } from "@/lib/office/projects";
import { getDepartments } from "@/lib/office/settings";
import { goodMonth, now } from "@/lib/office/team";

export const metadata = { title: "Calendar" };

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ m?: string; meeting?: string; all?: string; google?: string }> }) {
  const user = await requireUser();
  const q = await searchParams;
  const ym = goodMonth(q.m);
  const first = shift(`${ym}-01`, -new Date(`${ym}-01T00:00:00Z`).getUTCDay());
  const last = shift(first, 41);
  const seesAll = user.admin || levelOf(user, "overview") >= 1;
  const everyone = seesAll && q.all === "1";
  const list = sortEntries([...entries(user, first, last, everyone), ...(await googleEntries(user.id, first, last))]);
  const open = Number(q.meeting) ? getMeeting(user, Number(q.meeting)) : null;
  return <Calendar key={`${ym}-${q.meeting ?? ""}`} ym={ym} first={first} today={now().day} entries={list} meetings={listMeetings(user, first, last, everyone)} open={open} people={activePeople()} projects={listProjects(user).filter((p) => p.status !== "Done").map((p) => ({ id: p.id, name: p.name }))} departments={getDepartments().filter((d) => d.active).map((d) => ({ id: d.id, name: d.name }))} me={user.id} everyone={everyone} seesAll={seesAll} google={googleState(user.id)} said={q.google ?? ""} />;
}
