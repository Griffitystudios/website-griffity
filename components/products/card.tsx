import Link from "next/link";
import { ArrowUpRight } from "@/components/site/icons";
import type { Product } from "@/lib/content";
import Picture, { Stage } from "./picture";

/** Picture, small word, name and arrow. `shape` is the shape of the picture. */
export default function ProductCard({ product: p, shape, sizes, small }: { product: Product; shape: string; sizes: string; small?: boolean }) {
  return (
    <Link href={`/products/${p.slug}`} className="group flex h-full flex-col">
      {p.system ? <Stage of={p.picture} sizes={sizes} className={`wipe ${shape}`} /> : <div className={`wipe relative overflow-hidden rounded-[17px] bg-card ${shape}`}><Picture of={p.picture} fill focus={p.focus} sizes={sizes} className="object-cover" /></div>}
      <span className="mt-4 flex items-end justify-between gap-4 md:mt-5">
        <span className="min-w-0"><span className="block text-[13px] font-semibold text-label md:text-[15px]">{p.kind}</span><span className={`mt-0.5 block font-medium leading-[1.25] tracking-[-0.01em] transition-colors group-hover:text-label ${small ? "text-[23px] md:text-[22px] xl:text-[26px]" : "text-[23px] md:text-[28px] xl:text-[34px]"}`}>{p.name}</span></span>
        <ArrowUpRight className="h-6 w-6 shrink-0 text-gold transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}
