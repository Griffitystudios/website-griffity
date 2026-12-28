import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Works from "@/components/portfolio/works";
import Consultation from "@/components/site/consultation";
import Footer from "@/components/site/footer";
import Header from "@/components/site/header";
import { ArrowUpRight } from "@/components/site/icons";
import { ready } from "@/content/site";
import { getPortfolioPage, getProjects } from "@/lib/content";

const url = "https://www.griffitystudios.com/portfolio";

export async function generateMetadata(): Promise<Metadata> {
  const { title, description } = (await getPortfolioPage()).seo;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "Griffity Studios", type: "website", images: ["/logos/og-cover.jpg"] },
    twitter: { card: "summary_large_image", title, description, images: ["/logos/og-cover.jpg"] },
  };
}

export default async function PortfolioPage() {
  const [{ title, intro, stepsTitle, steps }, projects] = await Promise.all([getPortfolioPage(), getProjects()]);
  const lead = projects[0];
  return (
    <div className="menu-grid">
      <Header />
      <main className="overflow-x-clip">
        <div className="wrap pb-7 pt-[100px] md:pb-9 md:pt-[124px] xl:pb-12 xl:pt-[148px]">
          <div className="flex justify-between"><p className="eyebrow">[OUR WORKS]</p><p className="hidden text-[16px] text-soft md:block xl:text-[19px]">{intro}</p></div>
          <h1 className="whitespace-nowrap text-[clamp(34px,11.75vw,161px)] xl:text-[clamp(150px,12.3vw,178px)] font-bold leading-[1.1] tracking-[-0.045em] xl:-ml-2">{title.white} <span className="text-gold">{title.gold}</span></h1>
          <p className="mt-1 text-[16px] leading-[1.5] text-soft md:hidden">{intro}</p>
        </div>
        {lead && <Link href={`/portfolio/${lead.slug}`} className="group block border-y border-line">
          <article className="md:wrap md:grid md:min-h-[480px] md:grid-cols-[44.5%_1fr] xl:min-h-[660px]">
            <div className="relative aspect-square overflow-hidden bg-card md:aspect-auto"><Image src={lead.image} alt="" fill priority placeholder={lead.image.blurDataURL ? "blur" : "empty"} sizes="(min-width: 768px) 45vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" style={{ objectPosition: lead.focus }} /></div>
            <div className="flex flex-col justify-between gap-5 p-6 pb-8 md:py-9 md:pl-9 md:pr-0 xl:py-16 xl:pl-16">
              <div><p className="text-[14px] font-semibold text-label md:text-[18px]">{lead.type}</p><h2 className="mt-1.5 text-[38px] font-bold leading-[1.02] tracking-[-0.035em] transition-colors group-hover:text-gold md:mt-4 md:text-[54px] xl:text-[88px]">{lead.name}</h2></div>
              <div className="flex items-end justify-between gap-5 text-[16px] leading-[1.5] xl:text-[20px]">
                <p className="max-w-[340px]">{ready(lead.summary) ? lead.summary : "See the project"}</p>
                <span className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-gold text-navy md:h-[60px] md:w-[60px] xl:h-[84px] xl:w-[84px]"><ArrowUpRight className="h-[44%] w-[44%]" /></span>
              </div>
            </div>
          </article>
        </Link>}
        <Works projects={projects} />
        {steps.length > 0 && <section className="wrap pt-16 md:pt-24 xl:pt-[130px]">
          <p className="eyebrow">[HOW WE WORK]</p>
          <h2 className="mt-1.5 text-[32px] font-bold leading-[1.1] tracking-[-0.03em] md:text-[42px] xl:text-[52px]">{stepsTitle}</h2>
          <ol className="mt-8 grid gap-x-7 gap-y-7 md:mt-12 md:grid-cols-2 md:gap-y-11 xl:grid-cols-4 xl:gap-x-8">
            {steps.map((step, i) => (
              <li key={step.title} className="border-t border-line pt-4 md:pt-5">
                <p className="text-[28px] font-light leading-[1.2] text-gold md:text-[36px] xl:text-[42px]" aria-hidden>0{i + 1}</p>
                <h3 className="mt-1 text-[21px] font-medium md:mt-2.5 md:text-[24px] xl:text-[26px]">{step.title}</h3>
                <p className="mt-1 text-[16px] leading-[1.55] text-soft md:mt-2 md:text-[17px] xl:text-[18px]">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>}
        <Consultation />
      </main>
      <Footer />
    </div>
  );
}
