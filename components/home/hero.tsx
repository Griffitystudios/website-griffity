"use client";

import Image from "next/image";
import patanDay from "@/public/images/home/patan-day.jpg";
import { techBehemoths } from "@/content/site";
import ScrollCue from "@/components/site/scroll-cue";
import { useTheme } from "@/components/site/theme";

const awards = [
  ["graphics", "Best Graphics Design Company Nepal 2025"],
  ["mobile-app", "Best Mobile App Development Company Nepal 2025"],
  ["branding", "Best Branding Company Nepal 2025"],
];

export default function Hero() {
  const theme = useTheme();
  return (
    <section aria-label="Griffity Studios" className="relative h-[100svh] min-h-[600px] overflow-hidden">
      <div className="dark-only absolute inset-0">
        <picture>
          <source media="(max-width: 640px)" srcSet="/video/patan-night-phone.jpg" />
          <img src="/video/patan-night.jpg" alt="" className="h-full w-full object-cover" />
        </picture>
        {/* The video only downloads in dark mode, and phones get a smaller one. */}
        {theme === "dark" && (
          <video autoPlay loop muted playsInline aria-hidden className="absolute inset-0 h-full w-full object-cover motion-reduce:hidden">
            <source media="(max-width: 640px)" src="/video/patan-night-phone.mp4" type="video/mp4" />
            <source src="/video/patan-night.mp4" type="video/mp4" />
          </video>
        )}
      </div>
      {/* Swap this picture for the daytime Patan video when it is ready. */}
      <div className="light-only absolute inset-0">
        <Image src={patanDay} alt="" fill sizes="100vw" className="object-cover" />
      </div>
      <div className="absolute inset-x-0 bottom-0 h-[34%] bg-gradient-to-t from-page to-transparent" />

      <h1 className="sr-only">Griffity Studios: branding, design and web development in Nepal</h1>
      <a href={techBehemoths} target="_blank" rel="noopener noreferrer" className="absolute inset-x-0 top-[47%] flex justify-center gap-2 px-3 md:top-[36%] md:gap-6">
        {awards.map(([file, name]) => (
          <span key={file} className="w-[31%] max-w-[226px]">
            <Image src={`/images/awards/${file}-dark.webp`} alt={name} width={620} height={418} priority className="dark-only h-auto w-full" />
            <Image src={`/images/awards/${file}-light.webp`} alt={name} width={452} height={304} className="light-only h-auto w-full" />
          </span>
        ))}
      </a>
      <ScrollCue href="#about" className="absolute bottom-0 left-1/2 -translate-x-1/2 px-3 pt-2 text-ink" />
    </section>
  );
}
