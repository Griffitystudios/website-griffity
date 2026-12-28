"use client";

import { useEffect, useState } from "react";
import { tel } from "@/content/site";
import { useCompany } from "./company";
import { Captcha, Field, FileDrop, Send, useSend } from "./form";
import Heading from "./heading";
import { InView } from "./in-view";

const clock = () => new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kathmandu" });

function LocalTime() {
  const [time, setTime] = useState("");
  useEffect(() => {
    setTime(clock());
    const timer = setInterval(() => setTime(clock()), 10_000);
    return () => clearInterval(timer);
  }, []);
  return <span className="block min-h-[1.2em] leading-[1.2] xl:text-[52px]">{time}</span>;
}

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

/** "Book a free Consultation": contact details and the form. Used on the homepage and portfolio pages. */
export default function Consultation({ label = "GET IN TOUCH", white = "Book a free", gold = "Consultation." }: { label?: string; white?: string; gold?: string }) {
  const contact = useCompany();
  const { status, send, captcha } = useSend("/api/message");
  const small = "block text-[13px] text-label md:text-[15px] xl:text-[17px]";
  return (
    <section id="consultation">
      <InView amount={0.35} className="wrap grid gap-x-16 gap-y-9 pb-16 pt-24 md:gap-y-12 md:pb-24 md:pt-36 xl:pt-[150px] xl:grid-cols-[494px_1fr] xl:grid-rows-[auto_1fr]">
      <Heading label={label} gold={gold} className="rise xl:pt-[70px]">{white}<br /></Heading>
      <form onSubmit={send} className="space-y-1 md:space-y-7 xl:col-start-2 xl:row-span-2 xl:row-start-1">
        <div className="rise" style={delay(150)}><Field label="I'M" short="I'M" name="fullName" placeholder="JOHN SMITH" autoComplete="name" required maxLength={200} /></div>
        <div style={delay(270)} className="rise space-y-1 md:grid md:grid-cols-2 md:gap-7 md:space-y-0">
          <Field label="HERE IS MY EMAIL" short="MY EMAIL" name="email" type="email" placeholder="JOHN@EMAIL.COM" autoComplete="email" required maxLength={254} />
          <Field label="HERE IS MY PHONE NUMBER" short="MY PHONE" name="contact" type="tel" placeholder="+977 (980) 123 4567" autoComplete="tel" required maxLength={200} />
        </div>
        <div style={delay(390)} className="rise flex border-b border-line focus-within:border-gold md:block md:border-0">
          <label htmlFor="message" className="w-[116px] shrink-0 pt-3 text-[16px] leading-[1.5] md:pt-0 md:text-[19px]">MY PROJECT</label>
          <textarea id="message" name="message" rows={2} required maxLength={5000} placeholder="GOES LIKE............." className="field resize-y max-md:border-0" />
        </div>
        <div style={delay(510)} className="rise space-y-5 pt-5 md:space-y-7 md:pt-0">
          <FileDrop title="DRAG & DROP OR CLICK TO UPLOAD" phoneTitle="ATTACH A FILE" />
          <Captcha ref={captcha} />
          <Send status={status} label="SEND MESSAGE" sent="Thank you. Your message is with us, and we will reply soon." />
        </div>
      </form>
      <address id="contact-us" className="scroll-mt-[120px] grid grid-cols-2 gap-x-4 gap-y-5 text-[15px] not-italic leading-[1.45] md:text-[21px] xl:flex xl:flex-col xl:gap-6 xl:text-[24px]">
        <a href={contact.map || undefined} target="_blank" rel="noopener noreferrer" style={delay(200)} className="rise hover:text-label"><span className={small}>VISIT US</span>{contact.address}</a>
        <div style={delay(320)} className="rise"><span className={small}>CALL US</span>{contact.phones.map((phone) => <a key={phone} href={tel(phone)} className="block w-fit whitespace-nowrap hover:text-label">{phone}</a>)}</div>
        <a href={`mailto:${contact.email}`} style={delay(440)} className="rise hover:text-label"><span className={small}>EMAIL</span><span className="max-md:text-[14px]">{contact.email}</span></a>
        <div className="rise" style={delay(560)}><span className={small}>LOCAL TIME</span><LocalTime /></div>
      </address>
      </InView>
    </section>
  );
}
