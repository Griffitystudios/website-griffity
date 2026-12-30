import Link from "next/link";
import ProductCard from "@/components/products/card";
import Heading from "@/components/site/heading";
import { InView } from "@/components/site/in-view";
import type { Product } from "@/lib/content";

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

/** One big product and two smaller ones. Hidden while nothing is published. */
export default function Products({ white, gold, text, list }: { white: string; gold: string; text: string; list: Product[] }) {
  if (!list.length) return null;
  const [first, ...rest] = list;
  const three = rest.length === 2;
  return (
    <section id="products" className="wrap pt-24 md:pt-32 xl:pt-[150px]">
      <InView amount={0.5} className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
        <Heading label="04-OUR PRODUCTS" className="rise" gold={gold}>{white} </Heading>
        {text && <p className="rise text-[16px] leading-[1.55] text-soft md:max-w-[260px] md:text-[18px]" style={delay(150)}>{text}</p>}
      </InView>
      <InView amount={0.15} className={`mt-8 grid gap-8 md:mt-12 md:gap-7 ${three ? "md:grid-cols-[1.97fr_1fr]" : rest.length ? "md:grid-cols-2" : ""}`}>
        <div className={three ? "md:[&_.wipe]:aspect-auto md:[&_.wipe]:flex-1" : ""}><ProductCard product={first} shape={rest.length ? "aspect-[1.35]" : "aspect-[1.35] md:aspect-[2]"} sizes="(min-width: 768px) 66vw, 100vw" /></div>
        {three ? <div className="grid gap-8 md:gap-6">{rest.map((p, i) => <div key={p.slug} style={delay(150 + i * 150)}><ProductCard product={p} shape="aspect-[1.48] md:aspect-[1.68]" sizes="(min-width: 768px) 33vw, 100vw" small /></div>)}</div>
          : rest.map((p) => <div key={p.slug} style={delay(150)}><ProductCard product={p} shape="aspect-[1.35]" sizes="(min-width: 768px) 50vw, 100vw" /></div>)}
      </InView>
      <InView amount={0.4} className="mt-9 flex justify-center md:mt-12"><div className="rise max-md:w-full"><Link href="/products" className="btn-gold max-md:w-full">ALL PRODUCTS</Link></div></InView>
    </section>
  );
}
