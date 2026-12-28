import type { Metadata } from "next";
import Image from "next/image";
import Wall from "@/components/portfolio/wall";
import Consultation from "@/components/site/consultation";
import Footer from "@/components/site/footer";
import Header from "@/components/site/header";
import calendar from "@/public/images/works/calendar.jpg";
import cards from "@/public/images/works/cards.jpg";
import wardrobe from "@/public/images/works/wardrobe.jpg";

const url = "https://www.griffitystudios.com/portfolio";
const title = "Portfolio | Branding, Web & Design Work | Griffity Studios";
const description = "Selected branding, web, app, product and 3D work by Griffity Studios, a creative and tech studio in Lalitpur, Nepal.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { title, description, url, siteName: "Griffity Studios", type: "website", images: ["/logos/og-cover.jpg"] },
  twitter: { card: "summary_large_image", title, description, images: ["/logos/og-cover.jpg"] },
};

const photo = "absolute rounded-lg object-cover shadow-[0_16px_36px_rgba(0,0,0,.35)] md:rounded-[14px]";

export default function PortfolioPage() {
  return (
    <>
      <Header />
      <main className="overflow-x-clip">
        <div className="wrap relative pt-[98px] md:pt-[122px] xl:pt-[164px]">
          <Image src={calendar} alt="" priority sizes="330px" className={`${photo} right-[-40px] top-[118px] hidden h-[165px] w-[220px] rotate-6 md:block xl:right-[58px] xl:top-[160px] xl:h-[250px] xl:w-[330px]`} />
          <Image src={wardrobe} alt="" priority sizes="330px" className={`${photo} right-[-10px] top-[404px] hidden h-[240px] w-[330px] rotate-[7deg] xl:block`} />
          <Image src={cards} alt="" priority sizes="400px" className={`${photo} right-[-26px] top-[186px] h-[108px] w-[136px] -rotate-6 md:right-[96px] md:top-[284px] md:h-[195px] md:w-[260px] md:-rotate-[5deg] xl:right-[270px] xl:top-[386px] xl:h-[300px] xl:w-[400px]`} />
          <p className="eyebrow relative">[OUR WORKS]</p>
          <h1 className="relative mt-1 pb-10 text-[78px] font-bold leading-[0.94] tracking-[-0.045em] md:-ml-1.5 md:pb-9 md:text-[138px] xl:-ml-2.5 xl:mt-4 xl:pb-[120px] xl:text-[198px]">Selected<br /><span className="text-gold">Works</span></h1>
        </div>
        <Wall />
        <Consultation />
      </main>
      <Footer />
    </>
  );
}
