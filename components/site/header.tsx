"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { tel } from "@/content/site";
import Amber from "./amber";
import { useCompany } from "./company";
import { montserrat } from "@/fonts";
import { Close, LogoMark, MenuIcon } from "./icons";
import { markOpened } from "./loader";
import { ThemeToggle } from "./theme";

const CONSULTATION = "/#consultation";
const CONTACT = "/contact-us"; // the homepage, opened at the contact part

export const Wordmark = ({ className = "" }: { className?: string }) => (
  <span className={`${montserrat.className} whitespace-nowrap ${className}`}>
    <span className="font-semibold">GRIFFITY</span><span className="font-light">STUDIOS</span>
  </span>
);

type Props = {
  /** Icon colour at the top of the page: text colour, white over a photo, or navy over a bright colour */
  icons?: "ink" | "white" | "navy";
  logo?: "gold" | "navy" | "white";
  /** Festival flags or lights under the bar that slides in */
  hanging?: React.ReactNode;
};

export default function Header({ icons = "ink", logo = "gold", hanging }: Props) {
  const contact = useCompany();
  const { menu, socials } = contact;
  const socialLinks = [["Instagram", socials.instagram], ["TikTok", socials.tiktok], ["LinkedIn", socials.linkedin], ["WhatsApp", socials.whatsapp]].filter(([, href]) => href);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const closeButton = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  useEffect(markOpened, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 140);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    closeButton.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.documentElement.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      opener.current?.focus();
    };
  }, [open]);

  const openMenu = (e: React.MouseEvent<HTMLElement>) => {
    opener.current = e.currentTarget;
    setOpen(true);
  };
  /** Already on the homepage: move down instead of loading it again */
  const toContact = (e: React.MouseEvent) => {
    const part = document.getElementById("contact-us");
    if (!part || (pathname !== "/" && pathname !== CONTACT) || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    if (pathname !== CONTACT) history.pushState(null, "", CONTACT);
    // The page can only move again after the menu is closed
    setTimeout(() => part.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }), 60);
  };
  const isCurrent = (href: string) => (href === "/" ? pathname === "/" : !href.includes("#") && pathname.startsWith(href));
  const iconColour = { ink: "text-ink", white: "text-white", navy: "text-navy" }[icons];
  const logoColour = { gold: "text-gold", navy: "text-navy", white: "text-white" }[logo];
  const edge = "mx-auto w-full max-w-[1440px] px-6 md:px-12 xl:px-[66px]";

  return (
    <>
      <header className="absolute inset-x-0 top-0 z-30">
        <div className={`${edge} flex items-start justify-between pt-6 md:pt-[34px]`}>
          <Link href="/" aria-label="Griffity Studios, home">
            <LogoMark className={`h-[62px] w-[31px] md:h-[75px] md:w-[37px] ${logoColour}`} />
          </Link>
          <div className={`flex items-center gap-7 pt-3 md:gap-10 md:pt-5 ${iconColour}`}>
            <ThemeToggle className="-m-2 p-2" />
            <button type="button" onClick={openMenu} aria-label="Open menu" className="-m-3 p-3"><MenuIcon /></button>
          </div>
        </div>
      </header>

      {/* Bar that slides in when you scroll */}
      <div inert={!scrolled || open} className={`fixed inset-x-0 top-0 z-40 bg-page/80 text-ink backdrop-blur-xl transition-transform duration-300 ${scrolled ? "translate-y-0" : "-translate-y-full"}`}>
        <div className={`${edge} flex h-[72px] items-center justify-between md:h-[88px]`}>
          <Link href="/" aria-label="Griffity Studios, home"><Wordmark className="text-[18px] md:text-[22px]" /></Link>
          <div className="flex items-center gap-7 xl:gap-9">
            <Link href={CONTACT} onClick={toContact} className="hidden text-[17px] font-medium hover:text-label xl:block">Contact us</Link>
            <Link href={CONSULTATION} className="relative hidden rounded-[14px] bg-gold py-3 pl-[101px] pr-6 text-[14px] font-semibold text-navy hover:bg-[#e8b04a] md:block">
              {/* Amber at the phone. Her head comes out above the button, and the button cuts her off below. */}
              <Amber pose="bar" className="absolute bottom-0 left-[6px] [--h:69px]" />
              BOOK A FREE CONSULTATION
            </Link>
            <ThemeToggle className="-m-2 p-2" />
            <button type="button" onClick={openMenu} aria-label="Open menu" className="-m-3 p-3"><MenuIcon /></button>
          </div>
        </div>
        {hanging && <div className={`pointer-events-none absolute inset-x-0 top-full transition-opacity duration-300 ${scrolled ? "opacity-100" : "opacity-0"}`}>{hanging}</div>}
      </div>

      {/* Full-screen menu */}
      <div role="dialog" aria-modal="true" aria-label="Menu" inert={!open} className={`fixed inset-0 z-50 overflow-y-auto bg-page/90 text-ink backdrop-blur-xl transition-opacity duration-300 ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}>
        <div className={`${edge} flex min-h-full flex-col`}>
          <div className="flex items-start justify-between pt-6 md:pt-[34px]">
            <Link href="/" onClick={() => setOpen(false)} aria-label="Griffity Studios, home"><LogoMark className="h-[62px] w-[31px] text-gold md:h-[75px] md:w-[37px]" /></Link>
            <div className="flex items-center gap-7 pt-3 md:gap-10 md:pt-5">
              <ThemeToggle className="-m-2 p-2" />
              <button ref={closeButton} type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="-m-3 p-3"><Close /></button>
            </div>
          </div>
          <div className="grid flex-1 content-start gap-8 pb-12 pt-7 md:gap-14 md:pt-14 xl:grid-cols-[1fr_480px] xl:content-center xl:px-[55px] xl:pt-0">
            <nav aria-label="Main">
              <ul className="space-y-3 md:space-y-1">
                {menu.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} onClick={(e) => { setOpen(false); if (item.href === CONTACT) toContact(e); }} aria-current={isCurrent(item.href) ? "page" : undefined} className={`text-[26px] leading-[1.25] hover:text-gold md:text-[64px] md:font-bold md:leading-[1.2] md:tracking-[-0.03em] xl:text-[72px] ${isCurrent(item.href) ? "text-gold" : ""}`}>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="self-center">
              <div className="relative mt-16 w-full md:mt-[120px] md:w-fit xl:mt-0">
                <Amber pose="calls" className="absolute bottom-[calc(100%-15px)] right-[14px] z-10 [--h:115px] md:bottom-[calc(100%-16px)] md:right-0 md:[--h:140px]" />
                <Link href={CONSULTATION} onClick={() => setOpen(false)} className="btn-gold w-full font-semibold max-[359px]:px-2 max-[359px]:text-[15px] md:w-auto">BOOK A FREE CONSULTATION</Link>
              </div>
              <div className="mt-10 space-y-6 text-[16px] leading-[1.7] md:mt-14 md:text-[18px]">
                <div><p className="text-[13px] text-soft md:text-[14px]">HOURS</p>{contact.hours}</div>
                <div className="flex flex-wrap gap-x-12 gap-y-6 md:gap-x-20">
                  <div>
                    <p className="text-[13px] text-soft md:text-[14px]">CONTACT</p>
                    <a className="block hover:text-label" href={`mailto:${contact.email}`}>{contact.email}</a>
                    {contact.phones.map((p) => <a key={p} className="block hover:text-label" href={tel(p)}>{p}</a>)}
                    <a className="block hover:text-label" href={contact.map} target="_blank" rel="noopener noreferrer">{contact.address}</a>
                  </div>
                  <div>
                    <p className="text-[13px] text-soft md:text-[14px]">SOCIALS</p>
                    {socialLinks.map(([name, href]) => <a key={name} className="block hover:text-label" href={href} target="_blank" rel="noopener noreferrer">{name}</a>)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
