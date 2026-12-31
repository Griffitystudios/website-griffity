import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/site/footer";
import Square, { quiet } from "@/components/site/square";
import { FestivalOver, SiteFestival, SiteHeader } from "@/components/festivals/site";

export const metadata: Metadata = { title: "Page not found | Griffity Studios" };

export default function NotFound() {
  return (
    <>
      <span hidden data-missing />
      <SiteHeader />
      <SiteFestival photo>
        <Square name="lost" label="[404]" white="The dog ate" gold="this page." text="It is not here any more, or the address has a mistake." front={<FestivalOver />}>
          <Link href="/" className="btn-gold">BACK TO THE HOMEPAGE</Link>
          <Link href="/portfolio" className={quiet}>See our works</Link>
        </Square>
      </SiteFestival>
      <Footer />
    </>
  );
}
