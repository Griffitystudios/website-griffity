"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LuBookmark, LuInbox, LuUserRoundSearch, LuChartNoAxesCombined, LuConstruction, LuMail, LuBriefcase, LuBanknote, LuReceipt, LuBuilding2, LuCalendarCheck, LuCalendarClock, LuCircleHelp, LuClock, LuDownload, LuFileText, LuHash, LuHouse, LuImage, LuLayers, LuLayoutDashboard, LuListChecks, LuLogOut, LuMenu, LuMessageSquareQuote, LuPanelsTopLeft, LuScale, LuSettings, LuShield, LuSquareArrowOutUpRight, LuTrophy, LuUserRound, LuUsers, LuContact, LuNewspaper, LuX, LuBell, LuSquareCheckBig, LuFolderKanban, LuCalendarDays, LuSignature, LuNotebookPen, LuLandmark, LuFileMinus, LuStore, LuMegaphone, LuLaptop, LuBookOpen, LuChartColumn, LuHandshake, LuPartyPopper, LuQrCode, LuPackage } from "react-icons/lu";
import { signOut } from "@/app/office/actions";
import { Wordmark } from "@/components/site/header";
import { ThemeToggle } from "@/components/site/theme";

const icons = { shelf: LuBookmark, messages: LuInbox, applications: LuUserRoundSearch, analytics: LuChartNoAxesCombined, maintenance: LuConstruction, products: LuPackage, qr: LuQrCode, home: LuLayoutDashboard, articles: LuNewspaper, projects: LuPanelsTopLeft, jobs: LuBriefcase, testimonials: LuMessageSquareQuote, clients: LuBuilding2, awards: LuTrophy, services: LuLayers, faqs: LuCircleHelp, page: LuFileText, start: LuHouse, policy: LuScale, company: LuBuilding2, media: LuImage, people: LuUsers, roles: LuShield, activity: LuClock, references: LuHash, attendance: LuCalendarCheck, leave: LuCalendarClock, staff: LuContact, pay: LuReceipt, payroll: LuBanknote, rules: LuListChecks, downloads: LuDownload, settings: LuSettings, notices: LuBell, tasks: LuSquareCheckBig, work: LuFolderKanban, calendar: LuCalendarDays, letters: LuSignature, minutes: LuNotebookPen, board: LuLandmark, invoices: LuReceipt, bills: LuFileMinus, vendors: LuStore, announcements: LuMegaphone, assets: LuLaptop, sops: LuBookOpen, reports: LuChartColumn, customers: LuHandshake, quotes: LuFileText, email: LuMail, festivals: LuPartyPopper };
export type Group = { title: string; links: { href: string; label: string; icon: keyof typeof icons; count?: number }[] };

export default function Sidebar({ groups, name, role }: { groups: Group[]; name: string; role: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const isHere = (href: string) => (href === "/office" ? path === href : path === href || path.startsWith(`${href}/`));
  return (
    <>
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-ink/10 bg-page px-4 py-3.5 lg:hidden">
        <Link href="/office"><Wordmark className="text-[17px]" /></Link>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu" className="-m-2 p-2 text-[22px]">{open ? <LuX /> : <LuMenu />}</button>
      </div>
      <aside className={`${open ? "flex" : "hidden"} fixed inset-x-0 bottom-0 top-[54px] z-20 flex-col overflow-y-auto border-r border-ink/10 bg-page px-3 pb-4 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-[256px] lg:shrink-0`}>
        <Link href="/office" className="hidden px-3 pb-3 pt-6 lg:block"><Wordmark className="text-[18px]" /></Link>
        <nav aria-label="Office" className="flex-1">
          {groups.map((g) => (
            <div key={g.title} className="mt-4">
              {g.title && <p className="px-3 pb-1.5 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-label">{g.title}</p>}
              <ul>
                {g.links.map((l) => {
                  const Icon = icons[l.icon];
                  return (
                    <li key={l.href}>
                      <Link href={l.href} onClick={() => setOpen(false)} aria-current={isHere(l.href) ? "page" : undefined} className={`flex items-center gap-3 rounded-[10px] px-3 py-[7px] text-[14.5px] ${isHere(l.href) ? "bg-ink/10 font-medium" : "text-soft hover:text-ink"}`}>
                        <Icon className="h-[17px] w-[17px] shrink-0" aria-hidden />{l.label}
                        {l.count ? <span className="ml-auto rounded-full bg-gold px-2 text-[12px] font-semibold leading-[18px] text-navy">{l.count}</span> : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        <div className="mt-6 border-t border-ink/10 px-3 pt-4 text-[14px]">
          <a href="/" target="_blank" className="flex items-center gap-3 py-1.5 text-soft hover:text-ink"><LuSquareArrowOutUpRight className="h-[17px] w-[17px]" aria-hidden />Open website</a>
          <ThemeToggle label className="py-1.5 text-soft hover:text-ink [&_svg]:h-[17px] [&_svg]:w-[17px]" />
          <Link href="/office/account" onClick={() => setOpen(false)} className="flex items-center gap-3 py-1.5 hover:text-label"><LuUserRound className="h-[17px] w-[17px] shrink-0" aria-hidden /><span className="min-w-0 truncate">{name} <span className="text-soft">· {role}</span></span></Link>
          <form action={signOut}><button className="flex items-center gap-3 py-1.5 text-soft hover:text-ink"><LuLogOut className="h-[17px] w-[17px]" aria-hidden />Sign out</button></form>
        </div>
      </aside>
    </>
  );
}
