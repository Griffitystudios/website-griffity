import Link from "next/link";
import Footer from "@/components/site/footer";
import { SiteFestival, SiteHeader } from "@/components/festivals/site";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <SiteFestival>
      <main className="wrap flex min-h-[78svh] flex-col justify-center pb-16 pt-[130px]">
        <p className="eyebrow">[404]</p>
        <h1 className="title mt-2">This page is <span className="text-gold">not here.</span></h1>
        <p className="mt-5 max-w-[480px] text-[17px] leading-[1.55] text-soft md:text-[20px]">The link may be old, or the page may have moved.</p>
        <div className="mt-9 flex flex-col gap-3.5 md:flex-row"><Link href="/" className="btn-gold">BACK TO HOME</Link><Link href="/portfolio" className="btn-line">EXPLORE WORKS</Link></div>
      </main>
      </SiteFestival>
      <Footer />
    </>
  );
}
