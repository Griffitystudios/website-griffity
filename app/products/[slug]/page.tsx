import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import ProductCard from "@/components/products/card";
import Order from "@/components/products/order";
import Picture, { Stage } from "@/components/products/picture";
import { BigTitle, Price } from "@/components/products/words";
import Consultation from "@/components/site/consultation";
import Footer from "@/components/site/footer";
import { SiteFestival, SiteHeader } from "@/components/festivals/site";
import { InView } from "@/components/site/in-view";
import { ready } from "@/content/site";
import { getProducts, movedTo, type Product } from "@/lib/content";
import { jsonLdHtml } from "@/lib/json-ld";

type Props = { params: Promise<{ slug: string }> };
const site = "https://www.griffitystudios.com";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = (await getProducts()).find((x) => x.slug === slug);
  if (!p) return {};
  const title = p.seo.title || `${p.name} | Griffity Studios`, url = `${site}/products/${slug}`, { src, width, height } = p.picture.dark;
  const description = p.seo.description || (p.summary && !p.summary.startsWith("[") ? p.summary : `${p.name}, made by Griffity Studios in Lalitpur, Nepal.`);
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url, type: "website", images: [{ url: src, width, height }] }, twitter: { card: "summary_large_image", title, description, images: [src] } };
}

const h2 = "font-bold leading-[1.06] tracking-[-0.02em]";
const crumb = (p: Product) => <p className="eyebrow">[<Link href="/products" className="hover:underline">OUR PRODUCTS</Link> / {p.kind}]</p>;

function System({ p }: { p: Product }) {
  return (
    <>
      <div className="wrap pb-6 pt-[100px] md:pb-8 md:pt-[124px] xl:pb-9 xl:pt-[148px]">
        <div className="flex justify-between gap-4">{crumb(p)}<Link href="/products" className="hidden text-[16px] text-soft hover:text-label md:block xl:text-[19px]">Back to all products</Link></div>
        <BigTitle white={p.lines[0]} gold={p.lines[1]} />
      </div>
      <section className="border-t border-line">
        <div className="wrap pb-12 pt-8 md:pb-16 md:pt-12 xl:pb-[88px] xl:pt-14">
          <div className="gap-12 md:flex md:items-end md:justify-between xl:gap-20">
            {ready(p.summary) && <p className="max-w-[860px] text-[20px] font-medium leading-[1.38] md:text-[24px] xl:text-[32px]">{p.summary}</p>}
            <div className="mt-6 shrink-0 md:mt-0"><Price product={p} className="mb-4 text-[28px] xl:text-[36px]" /><Order product={p} /></div>
          </div>
          <InView amount={0.1} className="mt-8 md:mt-12 xl:mt-16"><div className="wipe overflow-hidden rounded-[17px] border border-line bg-card">
            <Picture of={p.picture} alt={p.name} priority sizes="(min-width: 1440px) 1198px, 100vw" className={`h-auto w-full ${p.phone ? "max-md:!hidden" : ""}`} />
            {p.phone && <div className="md:hidden"><Picture of={p.phone} alt={p.name} sizes="100vw" className="h-auto w-full" /></div>}
          </div></InView>
        </div>
      </section>
      {ready(p.about) && <About text={p.about} />}
      {p.points.map((x, i) => (
        <section key={i} className="border-t border-line">
          <InView amount={0.2} className={`wrap grid items-center gap-6 py-9 md:gap-12 md:py-12 xl:gap-[72px] xl:py-16 ${x.picture ? (i % 2 ? "md:grid-cols-[1.24fr_1fr]" : "md:grid-cols-[1fr_1.24fr]") : ""}`}>
            <div className="rise"><h2 className={`text-[30px] md:text-[38px] xl:text-[52px] ${h2}`}>{x.title}</h2>{ready(x.text) && x.text.split("\n").filter(Boolean).map((t) => <p key={t} className="mt-3 max-w-[560px] text-[16px] leading-[1.5] text-soft md:mt-4 md:text-[18px] xl:text-[19px]">{t}</p>)}</div>
            {x.picture && <div className={`rise ${i % 2 ? "md:-order-1" : ""}`} style={{ "--d": "150ms" } as React.CSSProperties}><Stage of={x.picture} sizes="(min-width: 768px) 55vw, 100vw" className="aspect-[1.32] xl:aspect-[1.26]" /></div>}
          </InView>
        </section>
      ))}
      {p.inside.length > 0 && (
        <section className="border-t border-line">
          <InView amount={0.15} className="wrap pb-11 pt-12 md:py-20 xl:py-[88px]">
            <p className="eyebrow">[WHAT IS INSIDE]</p><h2 className={`mt-1 text-[34px] md:text-[44px] xl:text-[56px] ${h2}`}>All in one <span className="text-gold">Place,</span></h2>
            <ul className="rise mt-6 columns-2 gap-[18px] md:mt-10 md:columns-3 md:gap-8 xl:columns-4">{p.inside.map((x) => <li key={x} className="break-inside-avoid border-t border-line py-[11px] text-[15px] leading-[1.45] md:py-[14px] md:text-[18px] xl:text-[20px]">{x}</li>)}</ul>
          </InView>
        </section>
      )}
    </>
  );
}

function Thing({ p }: { p: Product }) {
  return (
    <>
      <div className="wrap pb-4 pt-[98px] md:pb-6 md:pt-[124px]">{crumb(p)}</div>
      <section className="border-t border-line md:grid md:grid-cols-2">
        <div className="relative aspect-[.98] overflow-hidden bg-card md:aspect-auto md:min-h-[600px] xl:min-h-[820px]"><Picture of={p.picture} alt={p.name} fill priority focus={p.focus} sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" /></div>
        <div className="flex flex-col justify-between gap-8 px-6 pb-11 pt-8 md:px-9 md:py-12 xl:py-16 xl:pl-16 xl:pr-[max(121px,calc(50vw-599px))]">
          <div><h1 className="text-[40px] font-bold leading-[1.04] tracking-[-0.035em] md:text-[54px] xl:text-[80px]">{p.lines[0] && <>{p.lines[0]} <br className="hidden md:block" /></>}{p.lines[1]}</h1>{ready(p.summary) && <p className="mt-3 text-[17px] leading-[1.5] md:mt-5 xl:text-[20px]">{p.summary}</p>}</div>
          {p.details.length > 0 && <dl>{p.details.map((d) => <div key={d.name} className="flex justify-between gap-6 border-t border-line py-3 text-[16px] leading-[1.5] xl:text-[18px]"><dt className="text-soft">{d.name}</dt><dd className="text-right font-medium">{d.value}</dd></div>)}</dl>}
          <div><Price product={p} className="mb-5 text-[32px] xl:text-[40px]" /><Order product={p} many wide />{ready(p.delivery) && <p className="mt-4 text-[15px] leading-[1.5] text-soft">{p.delivery}</p>}</div>
        </div>
      </section>
      {ready(p.about) && <About text={p.about} />}
    </>
  );
}

const About = ({ text }: { text: string }) => (
  <section className="border-t border-line"><div className="wrap grid gap-3 py-11 md:grid-cols-[180px_1fr] md:gap-9 md:py-16 xl:grid-cols-[240px_1fr] xl:gap-20 xl:py-[88px]"><p className="eyebrow">[ABOUT IT]</p><p className="whitespace-pre-line text-[22px] font-medium leading-[1.4] md:text-[27px] xl:text-[36px]">{text}</p></div></section>
);

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const products = await getProducts();
  const at = products.findIndex((x) => x.slug === slug);
  if (at < 0) {
    const now = movedTo("products", slug);
    if (now) permanentRedirect(`/products/${now}`);
    notFound();
  }
  const p = products[at], more = [...products.slice(at + 1), ...products.slice(0, at)].slice(0, 2);
  // Google shows a price only when it is a plain number of rupees
  const amount = p.out ? null : /^(?:rs|npr)\.?\s*([\d,]+(?:\.\d+)?)$/i.exec(p.price)?.[1].replace(/,/g, "");
  const jsonLd = amount && !p.system ? { "@context": "https://schema.org", "@type": "Product", name: p.name, ...(ready(p.summary) && { description: p.summary }), image: `${site}${p.picture.dark.src}`, brand: { "@type": "Brand", name: "Griffity Studios" }, offers: { "@type": "Offer", price: amount, priceCurrency: "NPR", availability: "https://schema.org/InStock", url: `${site}/products/${p.slug}` } } : null;
  return (
    <div className="menu-grid">
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(jsonLd)} />}
      <SiteHeader />
      <SiteFestival>
      <main className="overflow-x-clip">
        {p.system ? <System p={p} /> : <Thing p={p} />}
        {p.pictures.length > 0 && <div className="border-t border-line"><div className="wrap grid grid-cols-2 gap-3 py-9 md:gap-7 md:py-16 xl:py-[88px]">{p.pictures.map((x, i) => { const alone = p.pictures.length % 2 === 1 && i === p.pictures.length - 1; return <InView key={x.src} amount={0.15} className={alone ? "col-span-2" : ""}><div className={`wipe relative overflow-hidden rounded-[17px] bg-card ${alone ? "aspect-[2]" : "aspect-[1.3]"}`}><Image src={x} alt="" fill sizes={alone ? "100vw" : "50vw"} placeholder={x.blurDataURL ? "blur" : "empty"} className="object-cover" /></div></InView>; })}</div></div>}
        {more.length > 0 && <section className="border-t border-line"><div className="wrap pt-12 md:pt-20 xl:pt-[88px]">
          <p className="eyebrow">[MORE PRODUCTS]</p><h2 className={`mt-1 text-[34px] md:text-[44px] xl:text-[56px] ${h2}`}>See the <span className="text-gold">others,</span></h2>
          <InView amount={0.15} className="mt-7 grid gap-8 md:mt-11 md:grid-cols-2 md:gap-7">{more.map((x) => <ProductCard key={x.slug} product={x} shape="aspect-[1.48] md:aspect-[1.62]" sizes="(min-width: 768px) 50vw, 100vw" small />)}</InView>
        </div></section>}
        <Consultation />
      </main>
      </SiteFestival>
      <Footer />
    </div>
  );
}
