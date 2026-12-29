import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { box, pageTitle, plain } from "@/components/admin/styles";
import { Answer, Write } from "@/components/portal/project";
import { percent, states } from "@/lib/office/project-words";
import { portalAccount } from "@/lib/portal/auth";
import { portalProject } from "@/lib/portal/data";

export const metadata = { title: "Project" };

const dayOf = (value: string) => new Date(`${value}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const timeOf = (value: number) => new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kathmandu" });
const h2 = "mb-3 mt-10 text-[18px] font-semibold";

export default async function PortalProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await portalAccount();
  if (!me) redirect("/portal/login");
  const found = portalProject(me.clientId, Number((await params).id));
  if (!found) notFound();
  const { project: p, milestones, tasks, files, comments, history } = found;
  const done = percent(p.done, p.tasks);
  return (
    <>
      <p className="mb-3 text-[14px]"><Link href="/portal" className="text-soft hover:text-label">← All projects</Link></p>
      <div className="flex flex-wrap items-start justify-between gap-4"><h1 className={`${pageTitle} [overflow-wrap:anywhere]`}>{p.name}</h1><a href={`/portal/pdf/project?id=${p.id}`} className={plain}>PDF</a></div>
      {p.about && <p className="mt-2 max-w-[680px] whitespace-pre-line text-soft">{p.about}</p>}
      <section className={`${box} mt-6 grid gap-5 p-5 sm:grid-cols-[1fr_auto] sm:items-end md:p-7`} aria-label="Progress">
        <div><p className="text-[40px] font-light leading-none text-label">{done}%</p><p className="mb-3 mt-1.5 text-[14px] text-soft">of the work is done</p><div className="h-2 overflow-hidden rounded-full bg-ink/10"><div className="h-full rounded-full bg-gold" style={{ width: `${done}%` }} /></div></div>
        <p className="text-[14.5px] sm:text-right"><span className="block font-medium">{p.status}</span>{p.due && <span className="text-soft">Planned for {dayOf(p.due)}</span>}</p>
      </section>

      {milestones.length > 0 && <><h2 className={h2}>Steps</h2><ol className="space-y-3">{milestones.map((m) => (
        <li key={m.id} className={`${box} p-5`}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1"><h3 className="font-semibold [overflow-wrap:anywhere]">{m.done && <span className="text-label">✓ </span>}{m.title}</h3><span className="text-[13.5px] text-soft">{m.done ? "Done" : m.due ? dayOf(m.due) : ""}</span></div>
          {m.about && <p className="mt-1.5 whitespace-pre-line text-[14.5px] text-soft">{m.about}</p>}
          {m.answer === "asked" && <Answer id={m.id} />}
          {m.answer === "approved" && <p className="mt-2 text-[14px] text-label">You approved this{m.answerAt && ` on ${timeOf(m.answerAt)}`}.</p>}
          {m.answer === "changes" && <p className="mt-2 text-[14px] text-label">You asked for changes{m.answerAt && ` on ${timeOf(m.answerAt)}`}.<span className="block whitespace-pre-line text-ink">{m.note}</span></p>}
        </li>
      ))}</ol></>}

      {tasks.length > 0 && <><h2 className={h2}>What we are working on</h2><ul className={`${box} divide-y divide-ink/10`}>{tasks.map((t) => <li key={t.id} className="flex flex-wrap justify-between gap-x-6 gap-y-1 px-5 py-3"><span className={`min-w-0 [overflow-wrap:anywhere] ${t.state === "done" ? "text-soft" : ""}`}>{t.title}</span><span className="text-[13.5px] text-soft">{states.find(([s]) => s === t.state)?.[1]}{t.due && t.state !== "done" && ` · ${dayOf(t.due)}`}</span></li>)}</ul></>}
      {files.length > 0 && <><h2 className={h2}>Files for you</h2><ul className={`${box} divide-y divide-ink/10`}>{files.map((f) => <li key={f.id} className="flex flex-wrap justify-between gap-x-6 gap-y-1 px-5 py-3"><a href={`/portal/file/${f.id}`} className="font-medium text-label underline underline-offset-4 [overflow-wrap:anywhere]">{f.name}</a><span className="text-[13.5px] text-soft">{timeOf(f.at)}</span></li>)}</ul></>}

      <h2 className={h2}>Conversation</h2>
      {comments.length > 0 && <ul className={`${box} mb-4 space-y-4 p-5`}>{comments.map((c) => <li key={c.id}><p className="text-[13px] text-soft"><b className="font-semibold text-ink">{c.client ? "You" : `${c.by}, Griffity Studios`}</b> · {timeOf(c.at)}</p><p className="mt-0.5 whitespace-pre-line [overflow-wrap:anywhere]">{c.text}</p></li>)}</ul>}
      <Write project={p.id} />

      {history.length > 0 && <><h2 className={h2}>What happened</h2><ul className={`${box} divide-y divide-ink/10`}>{history.map((e) => <li key={e.id} className="flex flex-wrap justify-between gap-x-6 px-5 py-2.5 text-[14px]"><span className="min-w-0 [overflow-wrap:anywhere]">{e.text}</span><span className="text-[13px] text-soft">{timeOf(e.at)}</span></li>)}</ul></>}
    </>
  );
}
