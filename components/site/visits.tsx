"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect, useState } from "react";
import { isWebsitePage } from "@/lib/maintenance";

const GOOGLE = "G-ERFLFTBEEK";
type Tag = (...args: unknown[]) => void;
/** Google counts it too, when the visitor accepted that */
export const tellGoogle = (event: string) => (window as { gtag?: Tag }).gtag?.("event", event, { page_path: location.pathname });
const send = (data: object) => { try { navigator.sendBeacon("/api/visit", JSON.stringify(data)); } catch { /* a missed visit is no problem */ } };

const KEY = "griffity-cookies";
const CHANGED = "griffity-cookies-changed";
type Choice = "yes" | "no" | "";
const read = (): Choice => { try { const v = localStorage.getItem(KEY); return v === "yes" || v === "no" ? v : ""; } catch { return ""; } };
function choose(value: Choice) {
  try { if (value) localStorage.setItem(KEY, value); else localStorage.removeItem(KEY); } catch { /* private window: asked again next time */ }
  if (value === "no") for (const name of document.cookie.split(/;\s*/).map((c) => c.split("=")[0]).filter((n) => /^_ga/.test(n))) for (const domain of ["", `; domain=${location.hostname}`, `; domain=.${location.hostname.replace(/^www\./, "")}`]) document.cookie = `${name}=; Max-Age=0; path=/${domain}`;
  window.dispatchEvent(new CustomEvent(CHANGED, { detail: value }));
}

let from: string | null = null; // the website the visitor came from, sent once
/** One page: counts it, how long it is looked at, and clicks on call, email and WhatsApp. No cookies. */
function useCounting(path: string, on: boolean) {
  useEffect(() => {
    if (!on || navigator.webdriver) return;
    const key = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");
    const q = new URLSearchParams(location.search);
    const first = from === null;
    if (first) from = document.referrer;
    // A little later, so a page that was only passed through does not count, and "not found" is on the screen
    let counted = false;
    const timer = setTimeout(() => {
      counted = true;
      send({ kind: "view", key, path, from: first ? from : "", source: first ? q.get("utm_source") : "", campaign: first ? q.get("utm_campaign") : "", zone: Intl.DateTimeFormat().resolvedOptions().timeZone, missing: Boolean(document.querySelector("[data-missing]")) });
    }, 400);
    let seen = 0, since = document.visibilityState === "visible" ? performance.now() : 0;
    const pause = () => { if (since) seen += performance.now() - since; since = 0; if (counted && seen > 1000) send({ kind: "time", key, seconds: Math.round(seen / 1000) }); };
    // Also while someone reads: a browser that is closed does not always send the last one
    const tick = setInterval(() => { if (since) { pause(); since = performance.now(); } }, 15_000);
    const look = () => { if (document.visibilityState === "hidden") pause(); else if (!since) since = performance.now(); };
    const click = (e: MouseEvent) => {
      const href = (e.target as Element | null)?.closest?.("a[href]")?.getAttribute("href") ?? "";
      const kind = /^tel:/i.test(href) ? "call" : /^mailto:/i.test(href) ? "email" : /^(https:\/\/(wa\.me|(api|web)\.whatsapp\.com)|whatsapp:)/i.test(href) ? "whatsapp" : "";
      if (kind) { send({ kind, path }); tellGoogle(`${kind}_click`); }
    };
    document.addEventListener("visibilitychange", look);
    window.addEventListener("pagehide", pause);
    document.addEventListener("click", click, true);
    return () => { clearTimeout(timer); clearInterval(tick); pause(); document.removeEventListener("visibilitychange", look); window.removeEventListener("pagehide", pause); document.removeEventListener("click", click, true); };
  }, [path, on]);
}

/** Only on the public pages. The office, the client portal and private links are never counted or sent to anyone. */
export default function Visits({ track, off }: { /** False on the test site: nothing goes to Google or Ahrefs */ track: boolean; /** A preview, or while the website is closed */ off?: boolean }) {
  const path = usePathname();
  const on = isWebsitePage(path) && !off;
  const [choice, setChoice] = useState<Choice | null>(null);
  useCounting(path, on);
  useEffect(() => {
    setChoice(read());
    const changed = (e: Event) => setChoice((e as CustomEvent<Choice>).detail);
    window.addEventListener(CHANGED, changed);
    return () => window.removeEventListener(CHANGED, changed);
  }, []);
  // Google's script stays once it is loaded, so it is told to be quiet
  useEffect(() => { (window as unknown as Record<string, boolean>)[`ga-disable-${GOOGLE}`] = !on || choice !== "yes"; }, [on, choice]);
  if (!on) return null;
  return (
    <>
      {track && <Script src="https://analytics.ahrefs.com/analytics.js" data-key="YZP9Yd1gdOh/bg8OscMkig" strategy="lazyOnload" />}
      {track && choice === "yes" && <>
        <Script id="google-start" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag("js",new Date());gtag("config","${GOOGLE}");`}</Script>
        <Script src={`https://www.googletagmanager.com/gtag/js?id=${GOOGLE}`} strategy="afterInteractive" />
      </>}
      {choice === "" && (
        <section aria-label="Cookies" className="fixed inset-x-3 bottom-3 z-[60] flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl border border-line bg-card px-5 py-4 text-[14px] leading-[1.5] text-ink shadow-[0_10px_40px_rgb(0_0_0/0.25)] md:inset-x-auto md:bottom-6 md:left-6 md:max-w-[560px] md:flex-nowrap">
          <p className="min-w-0 flex-1 basis-[240px]">May we use Google Analytics cookies to see which pages people read? <Link href="/cookie-policy" className="whitespace-nowrap text-label underline underline-offset-4">Cookie policy</Link></p>
          <div className="flex shrink-0 gap-2.5">
            <button type="button" onClick={() => choose("no")} className="rounded-[10px] border border-line px-4 py-2.5 font-medium leading-none hover:border-gold">No thanks</button>
            <button type="button" onClick={() => choose("yes")} className="rounded-[10px] border border-gold bg-gold px-4 py-2.5 font-medium leading-none text-navy hover:bg-[#e8b04a]">Accept</button>
          </div>
        </section>
      )}
    </>
  );
}

/** On the cookie policy page: change the answer later */
export function CookieChoice() {
  return <button type="button" onClick={() => choose("")} className="text-[16px] font-medium text-label underline underline-offset-4">Change my cookie choice</button>;
}
