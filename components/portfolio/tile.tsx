import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "@/components/site/icons";
import type { Project } from "@/content/projects";

type Props = { project: Project; label?: string; size?: "big" | "mid"; className?: string; sizes?: string };

/** One picture on the wall. The bottom fades into the project's own colour, so the name stays easy to read. */
export default function Tile({ project: p, label, size = "mid", className = "", sizes = "50vw" }: Props) {
  const name = size === "big" ? "text-[33px] md:text-[66px] xl:text-[clamp(84px,7.6vw,132px)]" : "text-[21px] md:text-[34px] xl:text-[clamp(44px,4vw,68px)]";
  return (
    <Link href={`/portfolio/${p.slug}`} className={`group relative block overflow-hidden ${p.text === "navy" ? "text-navy" : "text-white"} ${className}`} style={{ backgroundColor: p.colour }}>
      {p.artwork ? (
        <Image src={p.image} alt="" sizes={sizes} className="absolute left-1/2 top-[3%] h-[72%] w-auto max-w-none -translate-x-1/2 mix-blend-multiply transition-transform duration-700 group-hover:scale-[1.03]" />
      ) : (
        <Image src={p.image} alt="" fill sizes={sizes} placeholder="blur" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" style={{ objectPosition: p.focus }} />
      )}
      {!p.artwork && <span className="absolute inset-x-0 bottom-0 h-[46%]" style={{ background: `linear-gradient(to top, ${p.colour} 12%, transparent)` }} />}
      <span className="absolute inset-x-[18px] bottom-4 md:inset-x-7 md:bottom-6 xl:inset-x-12 xl:bottom-10">
        <span className="block text-[11px] font-semibold md:text-[14px] xl:text-[16px]">{label ?? p.type}</span>
        <span className={`mt-1 block font-bold leading-[1] tracking-[-0.035em] ${name}`}>{p.lines[0]} <br className={size === "big" ? "hidden md:inline" : ""} />{p.lines[1]}</span>
      </span>
      <span className={`absolute right-[18px] top-[18px] hidden h-9 w-9 items-center justify-center rounded-full md:right-7 md:top-7 md:flex md:h-[46px] md:w-[46px] xl:right-12 xl:top-12 xl:h-16 xl:w-16 ${p.text === "navy" ? "bg-navy text-white" : "bg-white text-navy"}`}><ArrowUpRight className="h-[44%] w-[44%]" /></span>
    </Link>
  );
}
