import Link from "next/link";
import { redirect } from "next/navigation";
import { portalSignOut } from "@/app/portal/actions";
import { box, pageTitle, plain } from "@/components/admin/styles";
import { cash } from "@/components/office/time";
import { percent } from "@/lib/office/project-words";
import PortalPaper from "@/components/office/portal-paper";
import { portalDocs } from "@/lib/office/docs";
import { portalAccount } from "@/lib/portal/auth";
import { portalInvoices, portalProjects } from "@/lib/portal/data";

export const metadata = { title: "Your projects and invoices" };

const dayOf = (value: string) => (value ? new Date(`${value}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "–");

export default async function PortalHome() {
  const me = await portalAccount();
  if (!me) redirect("/portal/login");
  const projects = portalProjects(me.clientId);
  const invoices = portalInvoices(me.clientId);
  const papers = portalDocs(me.clientId);
  const owed = [...Map.groupBy(invoices.filter((i) => i.total > i.paid), (i) => i.currency)].map(([currency, list]) => cash(list.reduce((t, i) => t + i.total - i.paid, 0), currency)).join(" and ");
  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-ink/10 pb-6">
        <div><p className="text-[13px] text-soft">Griffity Studios · Client portal</p><h1 className={`${pageTitle} mt-1`}>{me.clientName}</h1></div>
        <form action={portalSignOut}><button type="submit" className={plain}>Sign out</button></form>
      </header>

      <section className="mt-8">
        <h2 className="mb-3 text-[18px] font-semibold">Your projects</h2>
        {projects.length ? (
          <ul className={`${box} divide-y divide-ink/10 overflow-hidden`}>
            {projects.map((p) => <li key={p.id}><Link href={`/portal/project/${p.id}`} className="group grid gap-x-6 gap-y-2 px-5 py-4 md:grid-cols-[minmax(0,1fr)_170px_150px] md:items-center"><span><span className="block font-medium group-hover:text-label [overflow-wrap:anywhere]">{p.name}</span>{p.waiting > 0 && <span className="text-[13.5px] font-medium text-label">Waiting for your answer</span>}</span><span className="text-[13.5px] text-soft"><span className="mb-1.5 block h-1.5 overflow-hidden rounded-full bg-ink/10"><span className="block h-full rounded-full bg-gold" style={{ width: `${percent(p.done, p.tasks)}%` }} /></span>{percent(p.done, p.tasks)}% done</span><span className="text-[14px] text-soft">{p.status}{p.due && <span className="block text-[13px]">Planned for {dayOf(p.due)}</span>}</span></Link></li>)}
          </ul>
        ) : <p className={`${box} px-5 py-8 text-center text-soft`}>No projects yet.</p>}
      </section>

      {papers.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-[18px] font-semibold">Minutes and letters</h2>
          <ul className={`${box} divide-y divide-ink/10`}>{papers.map((p) => <PortalPaper key={p.id} paper={p} day={dayOf(p.day)} />)}</ul>
        </section>
      )}

      <section className="mt-10">
        <h2 className="mb-3 text-[18px] font-semibold">Invoices</h2>
        {invoices.length > 0 && <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><p className="text-soft">{owed ? `Balance due: ${owed}` : "Everything is paid."}</p><a href="/portal/pdf/statement" className={plain}>Statement as PDF</a></div>}
        {invoices.length ? (
          <ul className={`${box} divide-y divide-ink/10 overflow-hidden`}>
            {invoices.map((i) => <li key={i.id}><a href={`/portal/pdf/invoice?id=${i.id}`} className="grid gap-1 px-5 py-3.5 hover:text-label md:grid-cols-[minmax(0,1fr)_140px_140px_140px] md:items-center"><span className="font-medium tabular-nums">{i.number}</span><span className="text-[14px] text-soft">{dayOf(i.date)}</span><span className="text-[14px] tabular-nums">{cash(i.total, i.currency)}</span><span className="text-[14px] tabular-nums">{i.total - i.paid > 0 ? `Balance ${cash(i.total - i.paid, i.currency)}` : "Paid"}</span></a></li>)}
          </ul>
        ) : <p className={`${box} px-5 py-8 text-center text-soft`}>No invoices yet.</p>}
      </section>
    </>
  );
}
