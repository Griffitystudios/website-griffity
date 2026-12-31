import Link from "next/link";
import { box, pageTitle } from "@/components/admin/styles";
import VisitChart from "@/components/office/visit-chart";
import { requireUser } from "@/lib/admin/auth";
import { report, type Row } from "@/lib/visits/count";

export const metadata = { title: "Visitors" };

const ranges = [[1, "Today"], [7, "7 days"], [30, "30 days"], [90, "3 months"], [365, "12 months"]] as const;
const number = (n: number) => n.toLocaleString("en-IN");
const time = (s: number) => (s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} s`);
const day = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const countries = new Intl.DisplayNames(["en"], { type: "region" });

function Tile({ label, value, now, before }: { label: string; value: string; now?: number; before?: number }) {
  const change = now !== undefined && before ? Math.round(((now - before) / before) * 100) : null;
  return (
    <div className={`${box} px-5 py-4`}>
      <p className="text-[13px] text-soft">{label}</p>
      <p className="mt-1 text-[26px] font-semibold leading-[1.2] tracking-[-0.01em]">{value}</p>
      {change !== null && <p className="mt-1 text-[13px] text-soft">{change === 0 ? "Same as before" : `${change > 0 ? "↑" : "↓"} ${Math.abs(change)}% against before`}</p>}
    </div>
  );
}
function List({ title, note, rows, unit = "Visitors", by = "visitors", name = (x) => x, empty = "Nothing yet." }: { title: string; note?: string; rows: Row[]; unit?: string; by?: "visitors" | "count"; name?: (x: string) => string; empty?: string }) {
  const most = Math.max(1, ...rows.map((r) => r[by]));
  return (
    <section className={`${box} overflow-hidden`}>
      <div className="flex items-baseline justify-between gap-4 px-5 pt-5"><h2 className="text-[18px] font-semibold">{title}</h2>{rows.length > 0 && <span className="text-[13px] text-soft">{unit}</span>}</div>
      {note && <p className="mt-1 px-5 text-[13px] text-soft">{note}</p>}
      {rows.length ? <ul className="space-y-2.5 px-5 pb-5 pt-3">{rows.map((r) => (
        <li key={r.name} className="text-[14px]">
          <span className="flex justify-between gap-4"><span className="min-w-0 truncate" title={name(r.name)}>{name(r.name)}</span><span className="tabular-nums">{number(r[by])}</span></span>
          <span aria-hidden className="mt-1 block h-1 rounded-full bg-ink/[.07]"><span className="block h-full rounded-full bg-gold" style={{ width: `${Math.max(1.5, (r[by] / most) * 100)}%` }} /></span>
        </li>
      ))}</ul> : <p className="px-5 pb-5 pt-3 text-[14px] text-soft">{empty}</p>}
    </section>
  );
}

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requireUser("analytics");
  const asked = Number((await searchParams).days);
  const days = ranges.find(([d]) => d === asked)?.[0] ?? 30;
  const r = report(days), b = r.before;
  const clicks = r.now.call + r.now.email + r.now.whatsapp;
  return (
    <div className="mx-auto max-w-[1100px]">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div><h1 className={pageTitle}>Visitors</h1><p className="mt-1.5 text-soft">{r.live ? `${r.live} ${r.live === 1 ? "person is" : "people are"} on the website now.` : "Nobody is on the website right now."}</p></div>
        <nav aria-label="Time" className="flex flex-wrap gap-x-5 gap-y-2 text-[15px]">{ranges.map(([d, t]) => <Link key={d} href={`/office/analytics?days=${d}`} aria-current={d === days ? "page" : undefined} className={`border-b-2 pb-1 ${d === days ? "border-gold font-medium" : "border-transparent text-soft hover:text-ink"}`}>{t}</Link>)}</nav>
      </div>
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="Visitors" value={number(r.now.visitors)} now={r.now.visitors} before={b?.visitors} />
        <Tile label="Pages opened" value={number(r.now.views)} now={r.now.views} before={b?.views} />
        <Tile label="Average time" value={time(r.now.seconds)} now={r.now.seconds} before={b?.seconds} />
        <Tile label="Messages sent" value={number(r.now.message)} now={r.now.message} before={b?.message} />
      </div>
      {days > 1 && <section className={`${box} mb-5 p-5`}><h2 className="text-[18px] font-semibold">Visitors {days > 90 ? "each week" : "each day"}</h2><VisitChart points={r.points} weekly={days > 90} /></section>}
      <div className="mb-5 grid items-start gap-5 md:grid-cols-2">
        <List title="Pages" rows={r.pages} name={(p) => (p === "/" ? "Homepage" : p)} />
        <List title="Where they came from" note="Direct means they typed the address or used a saved link. Many apps also do not say where a visitor came from." rows={r.sources} />
        <section className={`${box} p-5`}>
          <h2 className="text-[18px] font-semibold">What they did</h2>
          <dl className="mt-3 divide-y divide-ink/10 text-[14px]">{([["Sent a message", r.now.message], ["Applied for a job", r.now.application], ["Pressed call", r.now.call], ["Pressed email", r.now.email], ["Pressed WhatsApp", r.now.whatsapp]] as const).map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2"><dt>{k}</dt><dd className="tabular-nums">{number(v)}</dd></div>)}</dl>
        </section>
        <List title="Where those people came from" note="Messages, applications and presses on call, email and WhatsApp." unit="Times" by="count" rows={r.leads} empty={clicks + r.now.message + r.now.application ? "Nothing yet." : "Nobody wrote or called yet."} />
        <List title="Countries" note="Estimated from the time zone of the device." rows={r.countries} name={(c) => countries.of(c) ?? c} />
        <List title="Devices" rows={r.devices} />
        {r.campaigns.length > 0 && <List title="Campaigns" note="From links with utm_campaign in them." rows={r.campaigns} />}
        {r.missing.length > 0 && <List title="Pages that were not found" note="People opened these addresses, but there is no such page." unit="Times" by="count" rows={r.missing} />}
      </div>
      <p className="max-w-[760px] text-[13px] leading-[1.6] text-soft">Counted by this website itself, without cookies and without saving who the visitor was. Someone who comes on two days counts twice. Robots and signed-in office people are not counted.{r.since ? ` Counting started on ${day(r.since)}.` : " Counting starts with the first visitor."}</p>
    </div>
  );
}
