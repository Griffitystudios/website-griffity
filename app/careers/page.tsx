import type { Metadata } from "next";
import Image from "next/image";
import { jobs } from "@/app/data/jobs-data";
import Jobs from "@/components/careers/jobs";
import Footer from "@/components/site/footer";
import Header from "@/components/site/header";
import ScrollCue from "@/components/site/scroll-cue";
import { contact } from "@/content/site";
import { fortune } from "@/fonts";
import meeting from "@/public/images/careers/office-meeting.jpg";
import laughing from "@/public/images/careers/team-laughing.jpg";
import teamTall from "@/public/images/careers/team-table-tall.jpg";
import teamWide from "@/public/images/careers/team-table-wide.jpg";

export const metadata: Metadata = {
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

const Page = () => {
  return (
    <>
      <Header icons="white" />
      <main>
        <section className="relative flex h-[82svh] min-h-[600px] max-h-[1000px] flex-col items-center overflow-hidden bg-navy text-center text-white md:h-[92svh]">
          <Image src={teamWide} alt="The Griffity team talking around a long table" fill priority sizes="100vw" placeholder="blur" className="hidden object-cover md:block" />
          <Image src={teamTall} alt="The Griffity team talking around a long table" fill priority sizes="100vw" placeholder="blur" className="object-cover md:hidden" />
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(4,32,47,.6),rgba(4,32,47,.2)_20%,rgba(4,32,47,.25)_40%,rgba(4,32,47,.72)_65%,rgba(4,32,47,.92))]" />
          <h1 className="relative mt-auto text-[42px] font-medium leading-[1.05] tracking-[-0.02em] md:text-[76px] xl:text-[96px]">
            one team.
            <span className={`${fortune.className} -mt-1 block whitespace-nowrap px-4 text-[88px] font-normal leading-[.95] tracking-normal text-gold md:text-[190px] xl:text-[270px]`}>endless stories.</span>
          </h1>
          <p className="relative mt-1 text-[16px] md:text-[21px] xl:text-[27px]">together, we create. together, we shine.</p>
          <ScrollCue href="#our-story" className="relative mt-10 px-3 pt-2 md:mt-12" />
        </section>

        <section id="our-story" className="wrap pb-12 pt-14 md:pb-20 md:pt-24 xl:pb-[110px] xl:pt-[130px]">
          <p className="eyebrow">[OUR STORY]</p>
          <h2 className="mt-3 text-[35px] font-bold leading-[1.08] tracking-[-0.03em] md:mt-6 md:text-[50px] xl:text-[80px]">
            We’re more than colleagues, we’re <span className="text-gold">a family that dreams, creates, and grows</span> side by side.
          </h2>
          <p className="mt-6 text-[17px] leading-[1.6] text-soft md:ml-auto md:mt-11 md:max-w-[470px] md:text-[19px] xl:max-w-[600px] xl:text-[22px]">
            Every idea we share, every laugh we exchange, and every challenge we overcome is part of our story, a story we’re proud to write, together.
          </p>
        </section>

        <section aria-label="Life at Griffity" className="grid grid-cols-[1fr_1fr] md:grid-cols-[36fr_28fr_36fr]">
          <Image src={laughing} alt="Team members laughing together" sizes="(min-width: 768px) 36vw, 50vw" placeholder="blur" className="h-[210px] w-full object-cover md:h-[38vw] md:max-h-[620px]" />
          <div className="flex items-end bg-card p-4 md:p-6 xl:p-9"><p className="text-[24px] font-bold leading-[1.05] tracking-[-0.03em] md:text-[clamp(26px,4vw,58px)]">Together with Heart &amp; Soul</p></div>
          <Image src={meeting} alt="The team in a meeting at the office" sizes="36vw" placeholder="blur" className="hidden h-[38vw] max-h-[620px] w-full object-cover object-[78%_50%] md:block" />
        </section>

        <section aria-labelledby="jobs-title">
          <div className="wrap pb-7 pt-14 md:pb-12 md:pt-24 xl:pt-[130px]">
            <p className="eyebrow">[OPEN JOBS]</p>
            <h2 id="jobs-title" className="mt-1 whitespace-nowrap text-[clamp(30px,9.9vw,136px)] font-bold leading-[1.04] tracking-[-0.045em]">Current <span className="text-gold">Openings,</span></h2>
          </div>
          {jobs.length ? <Jobs jobs={jobs} /> : <p className="wrap border-t border-line py-14 text-[18px] md:text-[22px]">We have no open jobs right now. You can still write to us.</p>}
        </section>

        <section className="border-t border-line">
          <div className="wrap pb-14 pt-12 md:pb-24 md:pt-20 xl:pb-[120px] xl:pt-[110px]">
            <p className="text-[16px] text-soft md:text-[21px]">Send mail for any inquiries.</p>
            <a href={`mailto:${contact.careersEmail}`} className="mt-1 block text-[clamp(26px,7.4vw,84px)] font-bold leading-[1.15] tracking-[-0.04em] hover:text-gold">{contact.careersEmail}</a>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
};

export default Page;
