"use client";

import { useEffect, useRef, useState } from "react";
import Heading from "@/components/site/heading";
import Amber from "@/components/site/amber";
import { InView } from "@/components/site/in-view";
import type { Faqs as Groups } from "@/lib/content";

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

type Props = { white: string; gold: string; text: string; faqs: Groups };

export default function Faqs({ white, gold, text, faqs }: Props) {
  const all = faqs.flatMap((f) => f.items);
  const start = faqs[0]?.items.slice(0, 2).map((i) => i.q) ?? [];
  const [topic, setTopic] = useState(0);
  const [asked, setAsked] = useState(start);
  const [touched, setTouched] = useState(false); // the first chat plays slowly, later answers come at once
  const last = useRef<HTMLLIElement>(null);
  const moved = useRef(false);

  // Keep the newest answer in view, but never jump when the page first loads.
  useEffect(() => {
    if (moved.current) last.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [asked]);

  const ask = (q: string) => {
    moved.current = true;
    setTouched(true);
    setAsked((list) => [...list.filter((x) => x !== q), q].slice(-3));
  };
  const choose = (i: number) => {
    setTopic(i);
    moved.current = true;
    setTouched(true);
    setAsked(i === 0 ? start : [faqs[i].items[0].q]);
  };
  if (!faqs.length) return null;
  const inTopic = (faqs[topic] ?? faqs[0]).items.map((i) => i.q).filter((q) => !asked.includes(q));
  const next = [...inTopic, ...all.map((i) => i.q).filter((q) => !asked.includes(q) && !inTopic.includes(q))].slice(0, 3);

  return (
    <section id="faqs" className="wrap grid gap-9 pt-28 md:pt-36 xl:pt-[170px] xl:grid-cols-[427px_1fr] xl:gap-20">
      <InView amount={0.4}>
        <Heading label="07-FAQS" className="rise" gold={gold}>{white}<br /></Heading>
        <p className="rise mt-5 max-w-[420px] text-[17px] leading-[1.55] text-soft md:mt-7 md:text-[20px]" style={delay(120)}>{text === "Ask us like you would ask a friend. Pick a question and we answer." ? "Ask Amber like you would ask a friend. Pick a question and she answers." : text}</p>
        <div className="rise mt-6 flex flex-wrap gap-2.5" style={delay(240)}>
          {faqs.map((f, i) => (
            <button key={f.topic} type="button" aria-pressed={i === topic} onClick={() => choose(i)} className={`rounded-full border px-[18px] py-2.5 text-[15px] font-medium leading-normal ${i === topic ? "border-gold bg-gold text-navy" : "border-line hover:border-gold"}`}>{f.topic}</button>
          ))}
        </div>
      </InView>
      <InView amount={0.15}>
        <ul aria-live="polite" className="space-y-4">
          {asked.map((q, i) => (
            <li key={q} ref={i === asked.length - 1 ? last : undefined} className="space-y-4">
              <p style={delay(touched ? 0 : i * 1000)} className="pop from-right ml-auto w-fit max-w-[92%] rounded-[24px] rounded-br-[5px] bg-gold px-5 py-3.5 text-[17px] font-medium leading-[1.4] text-navy md:px-6 md:text-[20px]">{q}</p>
              <div className="pop from-left flex items-end gap-3" style={delay(touched ? 380 : 500 + i * 1000)}>
                <span className="flex h-[58px] w-[58px] shrink-0 justify-center overflow-hidden rounded-full border border-line bg-card md:h-[84px] md:w-[84px]"><Amber pose="headset" className="mt-[3%] [--h:59px] md:[--h:86px]" /></span>
                <p className="max-w-[494px] rounded-[24px] rounded-bl-[5px] border border-line bg-card px-5 py-4 text-[16px] leading-[1.6] md:px-7 md:py-5 md:text-[18px]">{all.find((x) => x.q === q)!.a}</p>
              </div>
            </li>
          ))}
        </ul>
        {/* Every other answer is in the page too, so search engines and AI can read it without pressing a button */}
        <div hidden>{all.filter((i) => !asked.includes(i.q)).map((i) => <div key={i.q}><p>{i.q}</p><p>{i.a}</p></div>)}</div>
        <div className="rise mt-6 flex flex-wrap justify-end gap-2.5" style={delay(touched ? 0 : 1900)}>
          {next.map((q) => <button key={q} type="button" onClick={() => ask(q)} className="rounded-full border border-gold px-[18px] py-2.5 text-[15px] font-medium leading-normal hover:bg-gold hover:text-navy">{q}</button>)}
        </div>
      </InView>
    </section>
  );
}
