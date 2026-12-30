"use client";

import { useState } from "react";
import { useCompany } from "@/components/site/company";

type Props = { product: { name: string; slug: string; system: boolean; price: string; form: boolean; button: string; out: boolean }; /** With a number to choose */ many?: boolean; wide?: boolean };
/** Opens WhatsApp with a message that is written already, or fills in the form at the bottom of the page. */
export default function Order({ product: p, many, wide }: Props) {
  const { socials, phones } = useCompany();
  const [count, setCount] = useState(1);
  if (p.out) return <p className="text-[16px] font-medium text-soft">Not available right now</p>;
  const buys = !p.system && Boolean(p.price);
  const wish = buys ? `I would like to order ${count} × ${p.name}.` : p.system ? `I would like to see a demo of ${p.name}.` : `I would like to know more about ${p.name}.`;
  const phone = (/(?:wa\.me\/|phone=)\+?(\d{8,15})/.exec(socials.whatsapp)?.[1] ?? phones[0] ?? "").replace(/\D/g, "");
  const look = `btn-gold ${wide ? "w-full" : ""}`;
  const fill = () => {
    const box = document.getElementById("message") as HTMLTextAreaElement | null;
    if (!box) return;
    box.value = wish;
    document.getElementById("consultation")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    document.querySelector<HTMLInputElement>("#consultation input[name=fullName]")?.focus({ preventScroll: true });
  };
  return (
    <div className={wide ? "w-full" : ""}>
      {many && buys && (
        <div className="mb-5 flex items-center justify-between gap-4">
          <span className="text-[16px] text-soft">How many?</span>
          <div className="flex items-center rounded-[17px] border border-line text-[22px] font-medium">
            <button type="button" aria-label="One less" disabled={count === 1} onClick={() => setCount(count - 1)} className="px-5 py-2.5 hover:text-label disabled:opacity-30">–</button>
            <span aria-live="polite" className="min-w-[1.6em] text-center tabular-nums">{count}</span>
            <button type="button" aria-label="One more" disabled={count === 99} onClick={() => setCount(count + 1)} className="px-5 py-2.5 hover:text-label disabled:opacity-30">+</button>
          </div>
        </div>
      )}
      {p.form || !phone ? <button type="button" onClick={fill} className={look}>{p.button}</button>
        : <a href={`https://wa.me/${phone}?text=${encodeURIComponent(`Hi Griffity,\n\n${wish}\nhttps://www.griffitystudios.com/products/${p.slug}`)}`} target="_blank" rel="noopener noreferrer" className={look}>{p.button}</a>}
    </div>
  );
}
