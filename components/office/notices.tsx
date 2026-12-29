"use client";

import { useRouter } from "next/navigation";
import { readNotice } from "@/app/office/actions";
import { ago, box, pageTitle, plain } from "@/components/admin/ui";
import type { Notice } from "@/lib/office/notices";
import { useSend } from "./form";

export default function Notices({ list }: { list: Notice[] }) {
  const router = useRouter();
  const { busy, send } = useSend();
  return (
    <div className="mx-auto max-w-[800px]">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4"><h1 className={pageTitle}>Notifications</h1>{list.some((n) => !n.seen) && <button type="button" disabled={busy} onClick={() => send(() => readNotice(null))} className={plain}>Mark all as read</button>}</div>
      <ul className={`${box} divide-y divide-ink/10 overflow-hidden`}>{list.map((n) => <li key={n.id}><button type="button" onClick={async () => { if (!n.seen) await readNotice(n.id); router.push(n.href); router.refresh(); }} className="group flex w-full items-start gap-3 px-5 py-3.5 text-left"><span className={`mt-2 h-2 w-2 shrink-0 rounded-full ${n.seen ? "bg-transparent" : "bg-gold"}`} aria-label={n.seen ? undefined : "New"} /><span className="min-w-0"><span className={`block group-hover:text-label [overflow-wrap:anywhere] ${n.seen ? "text-soft" : "font-medium"}`}>{n.text}</span><span className="text-[13px] text-soft" suppressHydrationWarning>{ago(n.at)}</span></span></button></li>)}{!list.length && <li className="px-5 py-10 text-center text-soft">Nothing yet. When someone gives you work, you see it here.</li>}</ul>
    </div>
  );
}
