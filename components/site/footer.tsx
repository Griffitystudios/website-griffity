import Image from "next/image";
import Link from "next/link";
import { FaFacebookF, FaInstagram, FaLinkedinIn, FaTiktok, FaXTwitter, FaYoutube } from "react-icons/fa6";
import { getCompany, getServices } from "@/lib/content";
import { Wordmark } from "./header";


const policies = [
  { label: "Terms of Service", href: "/terms-of-service" },
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Cookie Policy", href: "/cookie-policy" },
];

export default async function Footer() {
  const { socials, techBehemoths, legalName } = await getCompany();
  const services = await getServices();
  const icons = [
    { Icon: FaFacebookF, label: "Facebook", href: socials.facebook },
    { Icon: FaInstagram, label: "Instagram", href: socials.instagram },
    { Icon: FaTiktok, label: "TikTok", href: socials.tiktok },
    { Icon: FaYoutube, label: "YouTube", href: socials.youtube },
    { Icon: FaXTwitter, label: "X", href: socials.x },
    { Icon: FaLinkedinIn, label: "LinkedIn", href: socials.linkedin },
  ].filter((i) => i.href);
  // Nepal time, so it changes at midnight here on January 1
  const year = new Date().toLocaleDateString("en-US", { year: "numeric", timeZone: "Asia/Kathmandu" });
  const copyright = `© ${year} ${legalName} All Rights Reserved.`;
  return (
    <footer>
      <div className="bg-foot text-ink">
        <div className="wrap py-8 md:py-11 xl:pb-16">
          <h2 className="hidden text-center text-[26px] md:block xl:text-[34px]">Follow <Wordmark /> on social media</h2>
          <ul className="flex justify-between md:mt-8 md:justify-center md:gap-9">
            {icons.map(({ Icon, label, href }) => (
              <li key={label}><a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="block p-1 text-[22px] hover:text-gold md:text-[27px]"><Icon /></a></li>
            ))}
          </ul>
          <ul className="mt-10 hidden justify-between text-[15px] font-semibold text-label md:flex xl:hidden">
            {services.map((s) => <li key={s.name}>{s.name}</li>)}
          </ul>
          <div className="mt-10 hidden justify-between gap-5 text-[15px] leading-[1.75] xl:flex">
            {services.map((s) => (
              <div key={s.name}>
                <p className="font-semibold text-label">{s.short || s.name}</p>
                <ul className="uppercase">{s.items.map((i) => <li key={i}>{i}</li>)}</ul>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="bg-bar text-white">
        <div className="wrap flex flex-col items-center gap-4 py-8 text-center xl:flex-row xl:items-end xl:justify-between xl:py-11 xl:text-left">
          <div>
            <div className="flex items-center justify-center gap-5 xl:justify-start">
              <Wordmark className="text-[25px] md:text-[33px]" />
              <a href={techBehemoths || undefined} target="_blank" rel="noopener noreferrer" aria-label="Trusted on TechBehemoths">
                <Image src="/images/trusted-on-techbehemoths.svg" alt="" width={90} height={49} className="h-[42px] w-auto" />
              </a>
            </div>
            <p className="mt-2 hidden text-[16px] font-light xl:block">{copyright}</p>
          </div>
          <ul className="flex divide-x divide-white/70 whitespace-nowrap text-[13px] max-[359px]:text-[12px] font-light md:text-[18px]">
            {policies.map((p) => <li key={p.href} className="px-3 max-[359px]:px-2 first:pl-0 last:pr-0 md:px-4"><Link href={p.href} className="hover:underline">{p.label}</Link></li>)}
          </ul>
          <p className="text-[13px] font-light md:text-[15px] xl:hidden">{copyright}</p>
        </div>
      </div>
    </footer>
  );
}
