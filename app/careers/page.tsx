import type { Metadata } from "next";
import Image from "next/image";
import Jobs from "@/components/careers/jobs";
import Amber from "@/components/site/amber";
import Footer from "@/components/site/footer";
import { FestivalOver, SiteFestival, SiteHeader } from "@/components/festivals/site";
import { InView } from "@/components/site/in-view";
import ScrollCue from "@/components/site/scroll-cue";
import { getCareersPage, getCompany, getJobs } from "@/lib/content";
import { fortune } from "@/fonts";

const base: Metadata = {
  title: "Join Griffity Studios | Careers in Nepal",
 description: "Join Griffity Studios Nepal. Explore career opportunities in branding, design, development, and digital marketing.",
  keywords: [
    "careers Nepal",
    "jobs at Griffity Studios",
    "creative jobs Nepal",
    "design jobs Kathmandu",
    "developer jobs Nepal",
    "marketing jobs Nepal",
    "UI UX designer jobs",
    "video production jobs",
    "branding jobs Nepal",
  ],
  authors: [{ name: "Griffity Studios Team" }],
  creator: "Griffity Studios",
  publisher: "Griffity Studios",
  alternates: {
    canonical: "https://www.griffitystudios.com/careers",
  },
  openGraph: {
    title: "Careers at Griffity Studios | Join Our Team",
    description: "Discover career opportunities at Griffity Studios Nepal in design, development, and technology.",
    url: "https://www.griffitystudios.com/careers",
    siteName: "Griffity Studios",
    images: [
      {
        url: "https://www.griffitystudios.com/logos/og-cover.jpg",
        width: 1200,
        height: 630,
        alt: "Careers at Griffity Studios",
        type: "image/jpeg",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Careers at Griffity Studios | Join Our Team",
   description: "Join Griffity Studios Nepal. Exciting career opportunities for creatives in design and development.",
    images: ["https://www.griffitystudios.com/logos/og-cover.jpg"],
    creator: "@GriffityStudios",
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export async function generateMetadata(): Promise<Metadata> {
  const { title, description } = (await getCareersPage()).seo;
  return { ...base, title, description };
}

const Page = async () => {
  const [page, jobs, contact] = await Promise.all([getCareersPage(), getJobs(), getCompany()]);
  return (
    <>
      <SiteHeader icons="white" />
      <SiteFestival photo>
      <main>
        <section className="relative flex h-[100svh] min-h-[600px] flex-col items-center overflow-hidden bg-navy text-center text-white">
          {page.heroImage && <Image src={page.heroImage} alt="The Griffity team" fill priority sizes="100vw" placeholder={page.heroImage.blurDataURL ? "blur" : "empty"} className="settle hidden object-cover md:block" />}
          {page.heroImagePhone && <Image src={page.heroImagePhone} alt="The Griffity team" fill priority sizes="100vw" placeholder={page.heroImagePhone.blurDataURL ? "blur" : "empty"} className="settle object-cover md:hidden" />}
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(4,32,47,.6),rgba(4,32,47,.2)_20%,rgba(4,32,47,.25)_40%,rgba(4,32,47,.72)_65%,rgba(4,32,47,.92))]" />
          <FestivalOver dark />
          <h1 className="relative mt-auto text-[42px] font-medium leading-[1.05] tracking-[-0.02em] md:text-[76px] xl:text-[96px]">
            <span className="arrive block" style={{ "--d": "200ms" } as React.CSSProperties}>{page.heroTitle}</span>
            <span style={{ "--d": "600ms" } as React.CSSProperties} className={`${fortune.className} write -mt-1 block whitespace-nowrap px-4 text-[88px] font-normal leading-[.95] tracking-normal text-gold md:text-[190px] xl:text-[270px]`}>{page.heroScript}</span>
          </h1>
          <p className="arrive relative mt-1 text-[16px] md:text-[21px] xl:text-[27px]" style={{ "--d": "1500ms" } as React.CSSProperties}>{page.heroText}</p>
          <ScrollCue href="#our-story" className="relative mt-10 px-3 pt-2 md:mt-12" />
        </section>

        <section id="our-story" className="wrap pb-12 pt-14 md:pb-20 md:pt-24 xl:pb-[110px] xl:pt-[130px]">
          <InView amount={0.3}>
          <p className="eyebrow rise">[OUR STORY]</p>
          <h2 style={{ "--d": "120ms" } as React.CSSProperties} className="rise mt-3 text-[35px] font-bold leading-[1.08] tracking-[-0.03em] md:mt-6 md:text-[50px] xl:text-[80px]">
            {page.storyStart} <span className="text-gold">{page.storyGold}</span> {page.storyEnd}
          </h2>
          <p style={{ "--d": "320ms" } as React.CSSProperties} className="rise mt-6 text-[17px] leading-[1.6] text-soft md:ml-auto md:mt-11 md:max-w-[470px] md:text-[19px] xl:max-w-[600px] xl:text-[22px]">
            {page.storyText}
          </p>
          </InView>
        </section>

        <section aria-label="Life at Griffity">
          <InView amount={0.25} className="grid grid-cols-[1fr_1fr] md:grid-cols-[36fr_28fr_36fr]">
          {page.photo1 && <div className="wipe flat overflow-hidden"><Image src={page.photo1} alt="The Griffity team at work" sizes="(min-width: 768px) 36vw, 50vw" placeholder={page.photo1.blurDataURL ? "blur" : "empty"} className="h-[210px] w-full object-cover md:h-[38vw] md:max-h-[620px]" style={{ objectPosition: page.photo1Focus || undefined }} /></div>}
          <div className="flex items-end bg-card p-4 md:p-6 xl:p-9"><p style={{ "--d": "450ms" } as React.CSSProperties} className="rise text-[24px] font-bold leading-[1.05] tracking-[-0.03em] md:text-[clamp(26px,4vw,58px)]">{page.photosText}</p></div>
          {page.photo2 && <div style={{ "--d": "250ms" } as React.CSSProperties} className="wipe flat hidden overflow-hidden md:block"><Image src={page.photo2} alt="The Griffity office" sizes="36vw" placeholder={page.photo2.blurDataURL ? "blur" : "empty"} className="h-[38vw] max-h-[620px] w-full object-cover" style={{ objectPosition: page.photo2Focus || undefined }} /></div>}
          </InView>
        </section>

        <section id="jobs" aria-labelledby="jobs-title">
          <InView amount={0.5} className="wrap pb-7 pt-14 md:pb-12 md:pt-24 xl:pt-[130px]">
            <p className="eyebrow rise">[OPEN JOBS]</p>
            <h2 id="jobs-title" style={{ "--d": "120ms" } as React.CSSProperties} className="rise mt-1 whitespace-nowrap text-[clamp(30px,9.9vw,136px)] font-bold leading-[1.04] tracking-[-0.045em]">Current <span className="text-gold">Openings,</span></h2>
          </InView>
          {jobs.length ? <Jobs jobs={jobs} /> : (
            <div className="border-t border-line">
              <div className="wrap flex flex-col items-center gap-x-10 pt-8 md:flex-row-reverse md:items-end md:justify-between md:pt-12 xl:pr-[140px]">
                <div className="flex w-full justify-center border-b border-line md:w-[46%] xl:w-[430px]"><Amber pose="nap" alt="Amber, the dog of the team, is asleep" className="-mb-px [--h:172px] md:[--h:190px] xl:[--h:236px]" /></div>
                <div className="w-full pb-4 pt-7 md:max-w-[560px] md:pb-0 md:pt-0">
                  <h3 className="text-[26px] font-bold leading-[1.15] tracking-[-0.02em] md:text-[34px]">No open jobs right now.</h3>
                  <p className="mt-3 text-[17px] leading-[1.55] text-soft md:text-[20px]">{/^We have no open jobs right now\./.test(page.noJobs) || !page.noJobs ? "Amber is having a nap. Send us your CV anyway, and we wake her up when something fits you." : page.noJobs}</p>
                  <a href={`mailto:${contact.careersEmail}?subject=My%20CV`} className="btn-gold mt-7 w-full md:w-auto">SEND YOUR CV</a>
                </div>
              </div>
            </div>
          )}
        </section>

        <section>
          <InView amount={0.3}><div className="line-in"><div className="wrap pb-14 pt-12 md:pb-24 md:pt-20 xl:pb-[120px] xl:pt-[110px]">
            <p className="rise text-[16px] text-soft md:text-[21px]">{page.mailText}</p>
            <a href={`mailto:${contact.careersEmail}`} style={{ "--d": "140ms" } as React.CSSProperties} className="rise mt-1 block text-[clamp(26px,7.4vw,84px)] font-bold leading-[1.15] tracking-[-0.04em] hover:text-gold">{contact.careersEmail}</a>
          </div></div></InView>
        </section>
      </main>
      </SiteFestival>
      <Footer />
    </>
  );
};

export default Page;
