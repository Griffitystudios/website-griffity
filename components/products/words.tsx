import type { Product } from "@/lib/content";

/** About how wide a text is, in ems of a bold title. A bit too wide is fine, too narrow would run out of the page. */
const ems = (text: string) => [...text].reduce((w, c) => w + (/[ilI.,'’]/.test(c) ? 0.28 : /[ftjr ]/.test(c) ? 0.38 : /[mwMW]/.test(c) ? 0.95 : /[A-Z0-9]/.test(c) ? 0.74 : c > "\u024f" ? 0.8 : 0.6) - 0.045, 0);
/** A title as wide as the page. Long names get smaller, and very long ones take two lines. */
export function BigTitle({ white, gold, className = "" }: { white: string; gold: string; className?: string }) {
  const whole = ems(`${white} ${gold}`.trim()), two = whole > 9.5, wide = two ? Math.max(ems(white), ems(gold), 6) : whole;
  return <h1 className={`font-bold leading-[1.12] tracking-[-0.045em] xl:-ml-2 ${className}`} style={{ fontSize: `min(${(86 / wide).toFixed(2)}vw, ${Math.min(192, 1198 / wide).toFixed(0)}px)` }}><span className="whitespace-nowrap">{white}</span> {two && <br />}<span className="whitespace-nowrap text-gold">{gold}</span></h1>;
}
export const Price = ({ product: p, className = "" }: { product: Product; className?: string }) => p.price ? <p className={`font-medium leading-[1.2] ${className}`}>{p.price}{p.priceNote && <span className="mt-1 block text-[16px] font-normal text-soft">{p.priceNote}</span>}</p> : null;
