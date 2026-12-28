import Sidebar, { type Group } from "@/components/admin/sidebar";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { all } from "@/lib/cms/db";
import { collections, pages } from "@/lib/cms/schema";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const waiting = Object.fromEntries(all<{ collection: string; n: number }>("SELECT collection, COUNT(*) AS n FROM items WHERE review = 1 GROUP BY collection").map((r) => [r.collection, r.n]));
  const pagesWaiting = new Set(all<{ key: string }>("SELECT key FROM pages WHERE review = 1").map((r) => r.key));
  const page = (group: string) => pages.filter((p) => p.group === group && levelOf(user, p.section)).map((p) => ({ href: `/admin/website/pages/${p.key}`, label: p.label, icon: p.key === "home" ? ("start" as const) : p.group === "Policies" ? ("policy" as const) : p.group === "Company" ? ("company" as const) : ("page" as const), count: levelOf(user, p.section) >= 2 && pagesWaiting.has(p.key) ? 1 : undefined }));
  const groups: Group[] = [
    { title: "", links: [{ href: "/admin", label: "Start", icon: "home" }] },
    { title: "Website", links: [
      ...collections.filter((c) => levelOf(user, c.key as "articles")).map((c) => ({ href: `/admin/website/${c.key}`, label: c.label, icon: c.key as "articles", count: levelOf(user, c.key as "articles") >= 2 ? waiting[c.key] : undefined })),
      ...(levelOf(user, "media") ? [{ href: "/admin/website/media", label: "Pictures and videos", icon: "media" as const }] : []),
    ] },
    { title: "Website pages", links: [...page("Pages"), ...page("Company"), ...page("Policies")] },
    { title: "Team", links: user.admin ? [{ href: "/admin/people", label: "People", icon: "people" }, { href: "/admin/roles", label: "Roles", icon: "roles" }, { href: "/admin/activity", label: "Activity", icon: "activity" }] : [] },
  ];
  return (
    <div className="min-h-dvh lg:flex">
      <Sidebar groups={groups.filter((g) => g.links.length)} name={user.name} role={user.role} />
      <main className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-9">{children}</main>
    </div>
  );
}
