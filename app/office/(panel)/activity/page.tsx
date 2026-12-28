import { box, pageTitle } from "@/components/admin/styles";
import { requireAdmin } from "@/lib/admin/auth";
import { all } from "@/lib/cms/db";

export const metadata = { title: "Activity" };

export default async function ActivityPage() {
  await requireAdmin();
  const rows = all<{ id: number; at: number; by: string; text: string }>("SELECT * FROM activity ORDER BY id DESC LIMIT 300");
  const when = (at: number) => new Date(at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kathmandu" });
  return (
    <div className="mx-auto max-w-[1000px]">
      <h1 className={pageTitle}>Activity</h1>
      <p className="mb-6 mt-1.5 text-soft">Who did what, newest first. Nepal time.</p>
      <ul className={`${box} divide-y divide-ink/10`}>
        {rows.map((r) => <li key={r.id} className="flex flex-wrap justify-between gap-x-6 px-5 py-3"><span className="[overflow-wrap:anywhere]"><span className="font-medium">{r.by}</span> <span className="text-soft">·</span> {r.text}</span><span className="text-[13px] text-soft">{when(r.at)}</span></li>)}
        {!rows.length && <li className="px-5 py-10 text-center text-soft">Nothing yet.</li>}
      </ul>
    </div>
  );
}
