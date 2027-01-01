"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import ReCAPTCHA from "react-google-recaptcha";
import Amber from "./amber";
import { useCompany } from "./company";
import ThankYou from "./thank-you";
import { useTheme } from "./theme";
import { tellGoogle } from "./visits";

const siteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY?.trim();
const MAX_MB = 5;

type Status = { state: "idle" | "sending" | "sent" | "error"; message?: string; /** It was sent and did not arrive, so it is not about a field */ lost?: boolean };

/** Sends a form to one of our API routes, with the file check and reCAPTCHA. */
export function useSend(url: string) {
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const captcha = useRef<ReCAPTCHA>(null);

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const file = data.get("attachment");
    if (file instanceof File && file.size > MAX_MB * 1024 * 1024)
      return setStatus({ state: "error", message: `That file is larger than ${MAX_MB} MB. Please choose a smaller one.` });
    if (!siteKey) return setStatus({ state: "error", message: "The form is not set up yet: the reCAPTCHA key is missing." });
    const token = captcha.current?.getValue();
    if (!token) return setStatus({ state: "error", message: "Please tick “I’m not a robot” first." });
    data.append("recaptchaToken", token);

    setStatus({ state: "sending" });
    try {
      const res = await fetch(url, { method: "POST", body: data });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error || "We could not send this. Please try again.");
      }
      form.reset();
      tellGoogle(url === "/api/join-us" ? "job_application" : "generate_lead");
      setStatus({ state: "sent" });
    } catch (err) {
      setStatus({ state: "error", lost: true, message: err instanceof TypeError ? "No connection. Please check your internet and try again." : (err as Error).message });
    } finally {
      captcha.current?.reset(); // each tick works only once
    }
  }
  return { status, send, captcha };
}

export function Captcha({ ref }: { ref: React.Ref<ReCAPTCHA> }) {
  const theme = useTheme();
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  // Google's code is heavy, so it only loads when the visitor comes close to the form
  useEffect(() => {
    if (!box.current) return;
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setNear(true); observer.disconnect(); } }, { rootMargin: "900px 0px" });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);
  if (!siteKey)
    return <p className="flex h-[78px] w-[304px] items-center rounded border border-dashed border-line px-4 text-[13px] text-soft">reCAPTCHA appears here once its key is set.</p>;
  // Google draws the box itself, so it is loaded again when the mode changes.
  return <div ref={box} className="h-[78px]">{near && theme && <ReCAPTCHA key={theme} ref={ref} sitekey={siteKey} theme={theme} />}</div>;
}

type FieldProps = { label: string; short?: string; name: string } & React.InputHTMLAttributes<HTMLInputElement>;

/** On phones the short label sits beside the box; on bigger screens the full label is above it. */
export function Field({ label, short, name, ...input }: FieldProps) {
  return (
    <div className={short ? "flex items-center border-b border-line focus-within:border-gold md:block md:border-0" : ""}>
      <label htmlFor={name} className={`text-[16px] leading-[1.5] md:text-[19px] ${short ? "w-[116px] shrink-0 md:w-auto" : "block"}`}>
        {short ? <><span className="md:hidden">{short}</span><span className="hidden md:inline">{label}</span></> : label}
      </label>
      <input id={name} name={name} {...input} className={`field ${short ? "max-md:border-0" : ""}`} />
    </div>
  );
}

export function FileDrop({ title, phoneTitle, required }: { title: string; phoneTitle: string; required?: boolean }) {
  const [file, setFile] = useState("");
  const [over, setOver] = useState(false);
  return (
    <div className={`relative rounded-md border border-dashed border-gold px-5 py-5 text-center text-[16px] leading-[1.45] focus-within:outline focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-gold md:py-6 md:text-[19px] ${over ? "bg-gold/10" : ""}`}>
      {/* The real file box covers the whole area, so clicking and dropping both work. */}
      <input
        type="file"
        name="attachment"
        aria-label={title}
        accept=".pdf,.doc,.docx"
        required={required}
        onChange={(e) => setFile(e.target.files?.[0]?.name ?? "")}
        onDragEnter={() => setOver(true)}
        onDragLeave={() => setOver(false)}
        onDrop={() => setOver(false)}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
      {file ? <span className="break-all">{file}</span> : <><span className="md:hidden">{phoneTitle}</span><span className="hidden md:inline">{title}</span></>}
      <span className="mt-0.5 block text-[12px] text-soft md:text-[14px]">{file ? "Click to choose another file" : `ACCEPTED FILE TYPE .PDF, .DOC, .DOCX (MAX ${MAX_MB}MB)`}</span>
    </div>
  );
}

export function Send({ status, label, sent }: { status: Status; label: string; sent: string }) {
  const [closed, setClosed] = useState<Status | null>(null);
  const { socials } = useCompany();
  return (
    <div>
      {status.state === "sent" && closed !== status && <ThankYou text={sent} onClose={() => setClosed(status)} />}
      {status.lost && (
        <div role="alert" className="mb-6 md:mb-7">
          <Amber pose="sorry" className="mx-auto [--h:128px] md:hidden" />
          <div className="flex items-end gap-6 rounded-[22px] border border-[#c8453b] bg-card px-5 py-5 md:py-0 md:pl-6 md:pr-7">
            <Amber pose="sorry" className="hidden self-end md:block md:[--h:150px]" />
            <div className="min-w-0 md:py-6">
              <p className="text-[20px] font-bold leading-[1.25] tracking-[-0.01em] md:text-[22px]">Your message did not go out.</p>
              <p className="mt-1.5 text-[15px] leading-[1.5] text-soft md:text-[16px]">{status.message} Everything you wrote is still here.</p>
              {socials.whatsapp && <a href={socials.whatsapp} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex rounded-[10px] border border-gold px-[18px] py-2.5 text-[14px] font-medium hover:text-label">WRITE ON WHATSAPP</a>}
            </div>
          </div>
        </div>
      )}
      <button type="submit" disabled={status.state === "sending"} className="btn-gold w-full disabled:opacity-60">{status.state === "sending" ? "SENDING…" : status.lost ? "TRY AGAIN" : label}</button>
      <p role="status" className={`mt-3 min-h-[1.5em] text-[15px] ${status.state === "error" && !status.lost ? "font-medium text-label" : "text-soft"}`}>
        {status.state === "error" && !status.lost ? status.message : <>By sending this, you agree to our <Link href="/privacy-policy" className="underline underline-offset-4">Privacy Policy</Link>.</>}
      </p>
    </div>
  );
}
