import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Hero from "@/components/home/hero";
import { FestivalEnd } from "@/components/festivals/sky";
import { ThemeToggle } from "@/components/site/theme";
import { requireUser } from "@/lib/admin/auth";
import { getAwards, getHome } from "@/lib/content";
import { isFestival, nameOf } from "@/lib/festivals/dates";
import { festivalOf } from "@/lib/festivals/show";

export const metadata: Metadata = { title: "Festival preview" };

/** The first screen of the homepage with a festival, before visitors see it */
export default async function FestivalPreview({ params }: { params: Promise<{ key: string }> }) {
  await requireUser("pages");
  const { key } = await params;
  if (!isFestival(key)) notFound();
  const festival = festivalOf(key);
  const [home, awards] = await Promise.all([getHome(), getAwards()]);
  return (
    <main>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-ink/10 bg-page px-4 py-3 text-[14px] md:px-6">
        <p><b className="font-semibold">{nameOf(key)}</b> <span className="text-soft">Preview. Visitors do not see this page.</span></p>
        <span className="flex items-center gap-5"><ThemeToggle label className="[&_svg]:h-[17px] [&_svg]:w-[17px]" /><Link href="/office/festivals" className="hover:text-label">Back to Festivals</Link></span>
      </div>
      <Hero night={home.night} day={home.day} awards={awards} link="" festival={festival} />
      <div className="px-5 pb-16 pt-12 text-center"><p className="mb-10 text-[14px] text-soft">At the end of every page</p><FestivalEnd festival={festival} /></div>
    </main>
  );
}
