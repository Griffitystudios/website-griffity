"use client";

import { useRouter } from "next/navigation";
import { Captcha, Field, FileDrop, Send, useSend } from "@/components/site/form";
import { ChevronDown } from "@/components/site/icons";

export default function ApplyForm({ jobs, current }: { jobs: { id: string; title: string }[]; current: { id: string; title: string } }) {
  const { status, send, captcha } = useSend("/api/join-us");
  const router = useRouter();
  return (
    <form onSubmit={send} className="space-y-6 md:space-y-8">
      <input type="hidden" name="position" value={current.title} />
      <div>
        <label htmlFor="job" className="block text-[16px] leading-[1.5] md:text-[19px]">I’M APPLYING FOR</label>
        <div className="relative">
          <select id="job" value={current.id} onChange={(e) => router.push(`/careers/apply/${e.target.value}`)} className="field cursor-pointer pr-9 uppercase">
            {jobs.map((j) => <option key={j.id} value={j.id} className="bg-page text-ink">{j.title}</option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-5 w-5 -translate-y-1/2 text-gold" />
        </div>
      </div>
      <Field label="MY FULL NAME IS" name="fullName" placeholder="JOHN SMITH" autoComplete="name" required maxLength={200} />
      <div className="grid gap-6 md:grid-cols-2 md:gap-7">
        <Field label="HERE IS MY EMAIL" name="email" type="email" placeholder="JOHN@EMAIL.COM" autoComplete="email" required maxLength={254} />
        <Field label="HERE IS MY PHONE NUMBER" name="contact" type="tel" placeholder="+977 (980) 123 4567" autoComplete="tel" required maxLength={200} />
      </div>
      <Field label="MY SHOWREEL OR PORTFOLIO" name="portfolio" type="url" placeholder="HTTPS://" maxLength={500} />
      <div>
        <label htmlFor="coverLetter" className="block text-[16px] leading-[1.5] md:text-[19px]">MY COVER LETTER</label>
        <textarea id="coverLetter" name="coverLetter" rows={4} required maxLength={5000} placeholder="MY COVER LETTER GOES LIKE............." className="field resize-y" />
      </div>
      <FileDrop title="DRAG & DROP OR CLICK TO UPLOAD MY RESUME" phoneTitle="TAP TO UPLOAD MY RESUME" required />
      <Captcha ref={captcha} />
      <Send status={status} label="SEND APPLICATION" sent="Thank you. Your application is in our inbox, and we will reply by email." />
    </form>
  );
}
