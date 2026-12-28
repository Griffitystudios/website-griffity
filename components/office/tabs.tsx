"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Tabs({ label, links }: { label: string; links: [string, string][] }) {
  const path = usePathname();
  return <nav aria-label={label} className="mb-6 flex flex-wrap gap-1">{links.map(([href, text]) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className={`rounded-[8px] px-4 py-2 text-[14px] font-medium ${path === href ? "bg-ink/10" : "text-soft hover:text-ink"}`}>{text}</Link>)}</nav>;
}
