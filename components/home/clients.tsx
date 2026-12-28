"use client";

import { useEffect, useState } from "react";
import { clients } from "@/content/site";

const groups: (typeof clients)[] = [];
for (let i = 0; i < clients.length; i += 3) groups.push(clients.slice(i, i + 3));

// Where the three boxes sit around the words
const places = [
  "left-1/2 top-0 -translate-x-1/2",
  "left-3 bottom-0 md:left-[2%] md:bottom-[6%]",
  "right-3 bottom-0 md:right-[2%] md:bottom-[20%]",
];

export default function Clients() {
  const [group, setGroup] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setGroup((g) => (g + 1) % groups.length), 3800);
    return () => clearInterval(timer);
  }, [paused]);

  return (
    <section id="clients" aria-label="Companies we have worked with" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} className="relative mx-auto mt-20 h-[590px] max-w-[1440px] md:mt-24 md:h-[600px] xl:h-[830px]">
      <div className="absolute inset-x-0 top-[222px] text-center font-semibold md:top-[270px] xl:top-[400px]">
        <p className="text-[14px] text-label md:text-[18px]">[ TRUSTED CLIENTS ]</p>
        <h2 className="mt-1 text-[47px] leading-[1.06] text-gold md:text-[60px] xl:text-[104px]">COMPANIES <br className="md:hidden" />WE HAVE<br />WORKED WITH</h2>
      </div>
      {groups.map((g, gi) => (
        <div key={gi} aria-hidden className={`absolute inset-0 transition-opacity duration-700 ${gi === group ? "opacity-100" : "opacity-0"}`}>
          {g.map((c, i) => (
            <figure key={c.name} className={`absolute w-[162px] md:w-[210px] xl:w-[320px] ${places[i]}`}>
              <div className="flex aspect-square items-center justify-center border border-gold/70 p-[14%]">
                <div className="logo-mask h-full w-full" style={{ "--logo": `url("/images/clientLogo/${c.logo}")` } as React.CSSProperties} />
              </div>
              <figcaption className="mt-2 whitespace-nowrap text-[11px] font-semibold text-label md:text-[14px] xl:text-[18px]">{c.name}</figcaption>
            </figure>
          ))}
        </div>
      ))}
      <ul className="sr-only">{clients.map((c) => <li key={c.name}>{c.name}</li>)}</ul>
    </section>
  );
}
