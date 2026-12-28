import Sidebar, { type Group } from "@/components/admin/sidebar";
import { levelOf, requireUser, usesWebsite } from "@/lib/admin/auth";
import { all } from "@/lib/cms/db";
import { collections, pages } from "@/lib/cms/schema";
import { powers, waitingLeaves } from "@/lib/office/team";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const waiting = Object.fromEntries(all<{ collection: string; n: number }>("SELECT collection, COUNT(*) AS n FROM items WHERE review = 1 GROUP BY collection").map((r) => [r.collection, r.n]));
  const pagesWaiting = new Set(all<{ key: string }>("SELECT key FROM pages WHERE review = 1").map((r) => r.key));
  const page = (group: string) => pages.filter((p) => p.group === group && levelOf(user, p.section)).map((p) => ({ href: `/office/website/pages/${p.key}`, label: p.label, icon: p.key === "home" ? ("start" as const) : p.group === "Policies" ? ("policy" as const) : p.group === "Company" ? ("company" as const) : ("page" as const), count: levelOf(user, p.section) >= 2 && pagesWaiting.has(p.key) ? 1 : undefined }));
  const groups: Group[] = [
    { title: "", links: [{ href: "/office", label: "Start", icon: "home" }] },
    { title: "Office", links: [
      ...(levelOf(user, "team") ? [
        { href: "/office/attendance", label: "Attendance", icon: "attendance" as const },
        { href: "/office/leave", label: "Leave", icon: "leave" as const, count: waitingLeaves(user) || undefined },
        { href: "/office/pay", label: "My payslips", icon: "pay" as const },
        ...(powers(user).others ? [{ href: "/office/staff", label: "Staff", icon: "staff" as const }] : []),
        ...(powers(user).rules ? [{ href: "/office/rules", label: "Work rules", icon: "rules" as const }] : []),
      ] : []),
      ...(levelOf(user, "payroll") ? [{ href: "/office/payroll", label: "Payroll", icon: "payroll" as const }] : []),
      ...(levelOf(user, "references") ? [{ href: "/office/references", label: "Reference numbers", icon: "references" as const }] : []),
      ...(levelOf(user, "letters") ? [{ href: "/office/letters", label: "Letters and contracts", icon: "references" as const }] : []),
      ...(levelOf(user, "work") ? [{ href: "/office/clients", label: "Clients", icon: "references" as const }, { href: "/office/projects", label: "Projects", icon: "references" as const }] : []),
      ...(levelOf(user, "money") ? [{ href: "/office/invoices", label: "Invoices", icon: "references" as const }, { href: "/office/bills", label: "Bills", icon: "references" as const }, { href: "/office/vendors", label: "Vendors", icon: "references" as const }] : []),
      ...(levelOf(user, "records") ? [{ href: "/office/announcements", label: "Announcements", icon: "references" as const }, { href: "/office/assets", label: "Assets", icon: "references" as const }, { href: "/office/meetings", label: "Meetings", icon: "references" as const }, { href: "/office/sops", label: "Procedures", icon: "references" as const }] : []),
      ...((levelOf(user, "money") >= 2 || levelOf(user, "work") >= 1 || levelOf(user, "letters") >= 1 || levelOf(user, "payroll") >= 2) ? [{ href: "/office/reports", label: "Reports", icon: "references" as const }] : []),
      ...(levelOf(user, "downloads") ? [{ href: "/office/downloads", label: "Downloads", icon: "downloads" as const }] : []),
    ] },
    { title: "Website", links: [
      ...collections.filter((c) => levelOf(user, c.key as "articles")).map((c) => ({ href: `/office/website/${c.key}`, label: c.label, icon: c.key as "articles", count: levelOf(user, c.key as "articles") >= 2 ? waiting[c.key] : undefined })),
      ...(usesWebsite(user) && levelOf(user, "media") ? [{ href: "/office/website/media", label: "Pictures and videos", icon: "media" as const }] : []),
    ] },
    { title: "Website pages", links: [...page("Pages"), ...page("Company"), ...page("Policies")] },
    { title: "Team", links: user.admin ? [{ href: "/office/people", label: "People", icon: "people" }, { href: "/office/roles", label: "Roles", icon: "roles" }, { href: "/office/activity", label: "Activity", icon: "activity" }, { href: "/office/settings", label: "Settings", icon: "settings" }] : [] },
  ];
  return (
    <div className="min-h-dvh lg:flex">
      <Sidebar groups={groups.filter((g) => g.links.length)} name={user.name} role={user.role} />
      <main className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-9">{children}</main>
    </div>
  );
}
