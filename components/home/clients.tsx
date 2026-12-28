"use client";

import { useEffect, useRef, useState } from "react";
import type { Client } from "@/lib/content";

const lines = [["COMPANIES", "WE", "HAVE"], ["WORKED", "WITH"]];

const Logo = ({ client, className = "" }: { client: Client; className?: string }) => (
  <figure className={`w-[168px] md:w-[230px] xl:w-[336px] ${className}`}>
    <div className="flex aspect-[336/382] items-center justify-center border border-gold/70 p-[14%]">
      <div className="logo-mask h-full w-full" style={{ "--logo": `url("${client.logo}")` } as React.CSSProperties} />
    </div>
    <figcaption className="mt-2.5 text-[12px] font-semibold leading-[1.35] text-label md:text-[14px] xl:text-[18px]">{client.name}</figcaption>
  </figure>
);

/** The words stay in the middle of the screen while the logos scroll past in front of them. */
export default function Clients({ side: sideClients, middle: middleClients }: { side: Client[]; middle: Client[] }) {
  const words = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(true);

  // Words blur in one by one each time they come into view
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setShown(entry.isIntersecting), { threshold: 0.25 });
    observer.observe(words.current!);
    return () => observer.disconnect();
  }, []);

  const rows = Math.max(Math.ceil(sideClients.length / 2), middleClients.length);
  let step = 0;
  const word = (delay: number) => ({ transitionDelay: shown ? `${delay}ms` : "0ms" });
  const look = `inline-block transition-[opacity,transform,filter] duration-500 ease-out ${shown ? "" : "translate-y-2.5 opacity-0 blur-[16px]"}`;

  return (
    <section id="clients" aria-label="Companies we have worked with" className="relative mt-24 md:mt-32 xl:mt-40">
      <div ref={words} className="sticky top-[calc(50svh-95px)] text-center font-semibold md:top-[calc(50svh-80px)] xl:top-[calc(50svh-128px)]">
        <p className={`text-[14px] text-label md:text-[18px] ${look}`} style={word(0)}>[ TRUSTED CLIENTS ]</p>
        <h2 className="mt-1 text-[47px] leading-[1.06] text-gold md:text-[60px] xl:text-[104px]">
          {lines.map((line, i) => (
            <span key={i} className="block">
              {line.map((w, k) => <span key={w}><span className={look} style={word(120 * ++step)}>{w}</span>{k < line.length - 1 && " "}{w === "COMPANIES" && <br className="md:hidden" />}</span>)}
            </span>
          ))}
        </h2>
      </div>
      <div className="relative mx-auto max-w-[1440px] space-y-24 px-6 pt-[34svh] md:space-y-20 md:px-12 xl:space-y-28 xl:px-14">
        {Array.from({ length: rows }, (_, i) => {
          const [left, right] = sideClients.slice(i * 2, i * 2 + 2);
          const middle = middleClients[i];
          return (
            <div key={i} className="space-y-24 md:space-y-20 xl:space-y-28">
              {left && (
                <div className="flex flex-col gap-12 md:flex-row md:justify-between">
                  <Logo client={left} />
                  {right && <Logo client={right} className="self-end md:self-auto" />}
                </div>
              )}
              {middle && <Logo client={middle} className="mx-auto" />}
            </div>
          );
        })}
      </div>
    </section>
  );
}
