import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Order from "@/components/products/order";
import Picture from "@/components/products/picture";
import { BigTitle, Price } from "@/components/products/words";
import Consultation from "@/components/site/consultation";
import Footer from "@/components/site/footer";
import { SiteFestival, SiteHeader } from "@/components/festivals/site";
import { InView } from "@/components/site/in-view";
import { ready } from "@/content/site";
import { getProducts, getProductsPage, type Product } from "@/lib/content";

const url = "https://www.griffitystudios.com/products";

export async function generateMetadata(): Promise<Metadata> {
  const { title, description } = (await getProductsPage()).seo;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url, siteName: "Griffity Studios", type: "website", images: ["/logos/og-cover.jpg"] }, twitter: { card: "summary_large_image", title, description, images: ["/logos/og-cover.jpg"] } };
}

const name = "font-bold leading-[1.04] tracking-[-0.035em] transition-colors hover:text-gold";

/** A system gets the whole width, with the screen under its name */
function System({ p, first }: { p: Product; first: boolean }) {
  return (
    <section className="border-t border-line">
      <div className="wrap pb-12 pt-9 md:pb-16 md:pt-14 xl:pb-[88px] xl:pt-[72px]">
        <div className="gap-10 md:flex md:items-end md:justify-between">
          <div><p className="text-[14px] font-semibold text-label md:text-[18px]">{p.kind}</p><h2 className={`mt-1.5 text-[40px] md:mt-3 md:text-[64px] xl:text-[100px] ${name}`}><Link href={`/products/${p.slug}`}>{p.lines[0] && <>{p.lines[0]} <br className="hidden md:block" /></>}{p.lines[1]}</Link></h2></div>
          <div className="mt-4 md:mt-0 md:w-[46%] xl:w-[460px]">{ready(p.summary) && <p className="text-[16px] leading-[1.5] md:text-[18px] xl:text-[20px]">{p.summary}</p>}<Price product={p} className="mt-4 text-[26px] xl:text-[30px]" /><div className="mt-6"><Order product={p} /></div></div>
        </div>
        <InView amount={0.1} className="mt-8 md:mt-12 xl:mt-14">
          <Link href={`/products/${p.slug}`} aria-label={`More about ${p.name}`} className="wipe block overflow-hidden rounded-[17px] border border-line bg-card">
            <Picture of={p.picture} priority={first} sizes="(min-width: 1440px) 1198px, 100vw" className={`h-auto w-full ${p.phone ? "max-md:!hidden" : ""}`} />
            {p.phone && <span className="block md:hidden"><Picture of={p.phone} sizes="100vw" className="h-auto w-full" /></span>}
          </Link>
        </InView>
        {p.points.length > 0 && <ul className="mt-9 grid gap-6 md:mt-12 md:grid-cols-3 md:gap-8">{p.points.slice(0, 3).map((x) => <li key={x.title} className="border-t border-line pt-4"><h3 className="text-[20px] font-medium leading-[1.3] xl:text-[24px]">{x.title.replace(/\.$/, "")}</h3>{ready(x.text) && <p className="mt-1.5 text-[16px] leading-[1.5] text-soft">{x.text.split("\n")[0]}</p>}</li>)}</ul>}
      </div>
    </section>
  );
}

/** Something to hold: the picture on one side, the words on the other */
function Thing({ p, flip, first }: { p: Product; flip: boolean; first: boolean }) {
  return (
    <section className={`border-t border-line md:grid ${flip ? "md:grid-cols-[1fr_44.5%]" : "md:grid-cols-[44.5%_1fr]"}`}>
      <Link href={`/products/${p.slug}`} aria-label={`More about ${p.name}`} className={`group relative block aspect-[1.2] overflow-hidden bg-card md:aspect-auto md:min-h-[460px] xl:min-h-[660px] ${flip ? "md:order-2" : ""}`}><Picture of={p.picture} fill priority={first} focus={p.focus} sizes="(min-width: 768px) 45vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" /></Link>
      <div className={`flex flex-col justify-between gap-6 px-6 pb-11 pt-7 md:py-10 xl:py-16 ${flip ? "md:pl-12 md:pr-9 xl:pl-[max(121px,calc(50vw-599px))] xl:pr-16" : "md:pl-9 md:pr-12 xl:pl-16 xl:pr-[max(121px,calc(50vw-599px))]"}`}>
        <div><p className="text-[14px] font-semibold text-label md:text-[18px]">{p.kind}</p><h2 className={`mt-1.5 text-[40px] md:mt-3 md:text-[54px] xl:text-[80px] ${name}`}><Link href={`/products/${p.slug}`}>{p.lines[0] && <>{p.lines[0]} <br className="hidden md:block" /></>}{p.lines[1]}</Link></h2></div>
        <div>{ready(p.summary) && <p className="max-w-[520px] text-[16px] leading-[1.5] md:text-[18px] xl:text-[20px]">{p.summary}</p>}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 md:mt-7"><Price product={p} className="text-[24px] xl:text-[30px]" />{p.out ? <Order product={p} /> : <Link href={`/products/${p.slug}`} className="btn-gold">{p.price ? p.button : "SEE IT"}</Link>}</div>
        </div>
      </div>
    </section>
  );
}

export default async function ProductsPage() {
  const [{ title, intro }, products] = await Promise.all([getProductsPage(), getProducts()]);
  // The page is not there while nothing is published
  if (!products.length) notFound();
  let things = 0;
  return (
    <div className="menu-grid">
      <SiteHeader />
      <SiteFestival>
      <main className="overflow-x-clip">
        <div className="wrap pb-7 pt-[100px] md:pb-9 md:pt-[124px] xl:pb-12 xl:pt-[148px]">
          <div className="flex justify-between"><p className="eyebrow">[OUR PRODUCTS]</p><p className="hidden text-[16px] text-soft md:block xl:text-[19px]">{intro}</p></div>
          <BigTitle white={title.white || "Our"} gold={title.gold || "Products"} />
          <p className="mt-1 text-[16px] leading-[1.5] text-soft md:hidden">{intro}</p>
        </div>
        {products.map((p, i) => (p.system ? <System key={p.slug} p={p} first={!i} /> : <Thing key={p.slug} p={p} first={!i} flip={things++ % 2 === 1} />))}
        <div className="border-t border-line" />
        <Consultation />
      </main>
      </SiteFestival>
      <Footer />
    </div>
  );
}
