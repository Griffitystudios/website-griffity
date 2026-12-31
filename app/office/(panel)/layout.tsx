import Sidebar, { type Group } from "@/components/admin/sidebar";
import { levelOf, requireUser, usesWebsite } from "@/lib/admin/auth";
import { all } from "@/lib/cms/db";
import { collections, pages } from "@/lib/cms/schema";
import { festivalsToCheck } from "@/lib/festivals/show";
import { isClosed, opensAt } from "@/lib/maintenance";
import { newOnes } from "@/lib/office/inbox";
import { unseen } from "@/lib/office/notices";
import { myTasks } from "@/lib/office/projects";
import { getSetting } from "@/lib/office/settings";
import { powers, waitingLeaves } from "@/lib/office/team";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const waiting = Object.fromEntries(all<{ collection: string; n: number }>("SELECT collection, COUNT(*) AS n FROM items WHERE review = 1 GROUP BY collection").map((r) => [r.collection, r.n]));
  const pagesWaiting = new Set(all<{ key: string }>("SELECT key FROM pages WHERE review = 1").map((r) => r.key));
  const page = (group: string) => pages.filter((p) => p.group === group && levelOf(user, p.section)).map((p) => ({ href: `/office/website/pages/${p.key}`, label: p.label, icon: p.key === "home" ? ("start" as const) : p.group === "Policies" ? ("policy" as const) : p.group === "Company" ? ("company" as const) : ("page" as const), count: levelOf(user, p.section) >= 2 && pagesWaiting.has(p.key) ? 1 : undefined }));
  const groups: Group[] = [
    { title: "", links: [
      { href: "/office", label: "Start", icon: "home" },
      { href: "/office/notices", label: "Notifications", icon: "notices", count: unseen(user.id) || undefined },
      { href: "/office/calendar", label: "Calendar", icon: "calendar" },
      { href: "/office/tasks", label: "Tasks", icon: "tasks", count: myTasks(user).length || undefined },
      { href: "/office/projects", label: "Projects", icon: "work" },
      { href: "/office/shelf", label: "Prompts and links", icon: "shelf" },
      ...(levelOf(user, "email") ? [{ href: "/office/email", label: "Email", icon: "email" as const }] : []),
      ...(levelOf(user, "messages") ? [{ href: "/office/messages", label: "Website messages", icon: "messages" as const, count: newOnes("message") || undefined }] : []),
      ...(levelOf(user, "applications") ? [{ href: "/office/applications", label: "Job applications", icon: "applications" as const, count: newOnes("application") || undefined }] : []),
      ...(levelOf(user, "work") ? [{ href: "/office/clients", label: "Clients", icon: "customers" as const }] : []),
    ] },
    { title: "Time and pay", links: levelOf(user, "team") || levelOf(user, "payroll") ? [
      ...(levelOf(user, "team") ? [
        { href: "/office/attendance", label: "Attendance", icon: "attendance" as const },
        { href: "/office/leave", label: "Leave", icon: "leave" as const, count: waitingLeaves(user) || undefined },
        { href: "/office/pay", label: "My payslips", icon: "pay" as const },
        ...(powers(user).others ? [{ href: "/office/staff", label: "Staff", icon: "staff" as const }] : []),
        ...(powers(user).rules ? [{ href: "/office/rules", label: "Work rules", icon: "rules" as const }] : []),
      ] : []),
      ...(levelOf(user, "payroll") ? [{ href: "/office/payroll", label: "Payroll", icon: "payroll" as const }] : []),
    ] : [] },
    { title: "Money", links: levelOf(user, "money") ? [{ href: "/office/quotes", label: "Quotations", icon: "quotes" }, { href: "/office/invoices", label: "Invoices", icon: "invoices" }, { href: "/office/bills", label: "Bills", icon: "bills" }, { href: "/office/vendors", label: "Vendors", icon: "vendors" }] : [] },
    { title: "Papers and company", links: [
      ...(levelOf(user, "references") ? [{ href: "/office/references", label: "Reference numbers", icon: "references" as const }] : []),
      ...(levelOf(user, "letters") || levelOf(user, "staffpapers") ? [{ href: "/office/letters", label: "Letters and contracts", icon: "letters" as const }] : []),
      { href: "/office/minutes", label: "Minutes", icon: "minutes" as const },
      ...(levelOf(user, "board") ? [{ href: "/office/board", label: "Board meetings", icon: "board" as const }] : []),
      ...(levelOf(user, "downloads") ? [{ href: "/office/downloads", label: "Downloads", icon: "downloads" as const }] : []),
      ...(levelOf(user, "records") ? [{ href: "/office/announcements", label: "Announcements", icon: "announcements" as const }, { href: "/office/assets", label: "Assets", icon: "assets" as const }, { href: "/office/sops", label: "Procedures", icon: "sops" as const }] : []),
      ...((levelOf(user, "overview") || levelOf(user, "money") >= 2 || levelOf(user, "work") >= 1 || levelOf(user, "letters") >= 1 || levelOf(user, "payroll") >= 2) ? [{ href: "/office/reports", label: "Reports", icon: "reports" as const }] : []),
    ] },
    { title: "Website", links: [
      ...(levelOf(user, "analytics") ? [{ href: "/office/analytics", label: "Visitors", icon: "analytics" as const }] : []),
      ...collections.filter((c) => levelOf(user, c.key as "articles")).map((c) => ({ href: `/office/website/${c.key}`, label: c.label, icon: c.key as "articles", count: levelOf(user, c.key as "articles") >= 2 ? waiting[c.key] : undefined })),
      ...(usesWebsite(user) && levelOf(user, "media") ? [{ href: "/office/website/media", label: "Pictures and videos", icon: "media" as const }] : []),
    ] },
    { title: "Website pages", links: [...(levelOf(user, "pages") ? [{ href: "/office/festivals", label: "Festivals", icon: "festivals" as const, count: levelOf(user, "pages") >= 2 ? festivalsToCheck() || undefined : undefined }] : []), ...page("Pages"), ...page("Company"), ...page("Policies")] },
    { title: "Team", links: user.admin ? [{ href: "/office/qr", label: "QR codes", icon: "qr" }, { href: "/office/people", label: "People", icon: "people" }, { href: "/office/roles", label: "Roles", icon: "roles" }, { href: "/office/activity", label: "Activity", icon: "activity" }, { href: "/office/maintenance", label: "Maintenance", icon: "maintenance" }, { href: "/office/settings", label: "Settings", icon: "settings" }] : [] },
  ];
  const maintenance = getSetting("maintenance"), opens = opensAt(maintenance.until);
  return (
    <div className="min-h-dvh lg:flex">
      <Sidebar groups={groups.filter((g) => g.links.length)} name={user.name} role={user.role} />
      <main className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-9">
        {isClosed(maintenance) && <p role="status" className="mx-auto mb-6 max-w-[1100px] rounded-[12px] bg-gold px-5 py-3 text-[14.5px] font-medium text-navy">The website is closed for visitors{opens ? `. It opens again ${opens}` : ""}.{user.admin && <a href="/office/maintenance" className="ml-3 font-semibold underline underline-offset-4">Open it again</a>}</p>}
        {children}
      </main>
    </div>
  );
}
