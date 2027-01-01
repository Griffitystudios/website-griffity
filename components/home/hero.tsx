"use client";

import { useEffect, useState } from "react";
import { bellefair } from "@/fonts";
import FestivalIcon from "@/components/festivals/icon";
import FestivalScene from "@/components/festivals/scene";
import FestivalSky from "@/components/festivals/sky";
import ScrollCue from "@/components/site/scroll-cue";
import { useTheme } from "@/components/site/theme";
import type { Scene as Files } from "@/lib/content";
import type { Pieces } from "@/lib/amber/draw";
import type { Festival } from "@/lib/festivals/show";

/** Night video in dark mode, day video in light mode. Only the one in use downloads, and phones get a smaller one. */
function Scene({ files, playing, className }: { files: Files; playing: boolean; className: string }) {
  return (
    <div className={`${className} absolute inset-0`}>
      <picture>
        <source media="(max-width: 640px)" srcSet={files.imagePhone} />
        <img src={files.image} alt="" loading="lazy" fetchPriority="high" className="h-full w-full object-cover object-[50%_80%] sm:object-bottom" />
      </picture>
      {playing && files.video && (
        <video autoPlay loop muted playsInline aria-hidden className="absolute inset-0 h-full w-full object-cover object-[50%_80%] sm:object-bottom motion-reduce:hidden">
          <source media="(max-width: 640px)" src={files.videoPhone} type="video/mp4" />
          <source src={files.video} type="video/mp4" />
        </video>
      )}
    </div>
  );
}

const glow = "bg-[radial-gradient(closest-side,var(--glow),transparent)] [--glow:rgb(219_160_57/.34)] [[data-theme=light]_&]:[--glow:rgb(243_230_216/.95)]";

type Props = { night: Files; day: Files; awards: { lines: string[]; year: string }[]; link: string; festival?: Festival | null; /** She sits above “Scroll to explore” on days without a festival */ amber?: Pieces | null };

export default function Hero({ night, day, awards, link, festival, amber }: Props) {
  const theme = useTheme();
  // The picture comes first. The video is large, so it starts when everything else is there.
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const go = () => setLoaded(true);
    if (document.readyState === "complete") return go();
    window.addEventListener("load", go);
    return () => window.removeEventListener("load", go);
  }, []);
  return (
    <section aria-label="Griffity Studios" className="relative h-[100svh] min-h-[600px] overflow-hidden">
      <Scene files={night} playing={loaded && theme === "dark"} className="dark-only" />
      <Scene files={day} playing={loaded && theme === "light"} className="light-only" />
      {/* Soft edge into the page below */}
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-[26%] bg-[linear-gradient(to_top,rgb(var(--page)),rgb(var(--page)/.74)_22%,rgb(var(--page)/.32)_52%,rgb(var(--page)/.08)_78%,transparent)]" />

      {festival && <FestivalSky festival={festival} />}

      <h1 className="sr-only">Griffity Studios: branding, design and web development in Nepal</h1>
      <a href={link || undefined} target="_blank" rel="noopener noreferrer" className={`absolute inset-x-0 top-[33%] flex justify-center gap-1.5 px-2 text-ink md:top-[31%] md:gap-4 ${bellefair.className}`}>
        {awards.map((award) => (
          <span key={award.lines.join()} className="award w-[32.5%] max-w-[236px]">
            <span className="award-text">
              <span className="block text-[8.5cqw]">BEST</span>
              {award.lines.map((line) => <span key={line} className={`block ${line.length > 9 ? "text-[8.3cqw]" : "text-[10.4cqw]"}`}>{line}</span>)}
              <span className="block pt-[1cqw] text-[7cqw]">COMPANY {award.year}</span>
            </span>
          </span>
        ))}
      </a>
      {/* A soft light behind the drawing and Amber, because the picture is busy by day and she is black at night */}
      {festival ? (
        <div className={`absolute bottom-[86px] left-1/2 -translate-x-1/2 md:bottom-[106px] ${festival.amber ? "w-[209px] md:w-[265px]" : "w-[277px]"}`}>
          <div aria-hidden className={`absolute inset-x-[-10%] bottom-[-14%] ${festival.amber ? "h-[120%]" : "light-only h-[78%]"} ${glow}`} />
          {festival.amber ? <FestivalScene small icon={festival.icon} amber={festival.amber} className="w-full" /> : <FestivalIcon icon={festival.icon} className="relative" />}
        </div>
      ) : amber && (
        <div className="absolute bottom-[86px] left-1/2 w-[76px] -translate-x-1/2 md:bottom-[106px] md:w-[95px]">
          <div aria-hidden className={`absolute inset-x-[-50%] inset-y-[-16%] ${glow}`} />
          <FestivalScene amber={amber} className="w-full" />
        </div>
      )}
      <ScrollCue href="#about" wish={festival?.wish} className="absolute bottom-0 left-1/2 -translate-x-1/2 px-3 pt-2 text-ink" />
    </section>
  );
}
