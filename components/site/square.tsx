import type { ReactNode } from "react";

/** The empty Durbar Square of the homepage behind a few words. The pictures move by themselves and come from design/square-pages. */
const EDITION = 2;
const file = (name: string) => `/images/square/${name}.svg?v=${EDITION}`;

function Picture({ name, side, className }: { name: string; side: string; className: string }) {
  return (
    <picture className={className}>
      <source media="(max-width: 640px)" srcSet={file(`${name}-phone`)} />
      <source media="(max-width: 1279px) and (orientation: portrait)" srcSet={file(`${name}-tablet`)} />
      {/* On an upright tablet the square is lower, so the words stand in the sky. The colour above it is the top of the picture. */}
      <img src={file(name)} alt="" className={`absolute inset-x-0 bottom-0 h-full w-full object-cover sm:max-xl:portrait:h-[72%] ${side}`} />
    </picture>
  );
}

type Props = { name: "lost" | "repair"; label: string; white: string; gold: string; text: ReactNode; front?: ReactNode; children: ReactNode };

export default function Square({ name, label, white, gold, text, front, children }: Props) {
  // The temple with the workers stands on the right, so tablets look a little more that way
  const side = name === "repair" ? "object-bottom sm:max-xl:portrait:object-[92%_100%]" : "object-bottom";
  return (
    <main className="square relative min-h-[max(100svh,740px)] overflow-hidden sm:min-h-[max(100svh,680px)]">
      <Picture name={`${name}-night`} side={side} className="dark-only" />
      <Picture name={`${name}-day`} side={side} className="light-only" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-[22%] bg-[linear-gradient(to_top,rgb(var(--page)),rgb(var(--page)/.74)_22%,rgb(var(--page)/.32)_52%,rgb(var(--page)/.08)_78%,transparent)]" />
      {front}
      <div className={`relative z-10 mx-auto flex max-w-[820px] flex-col items-center px-5 pt-[96px] text-center sm:pt-[max(88px,11.5svh)] ${name === "repair" ? "lg:landscape:-translate-x-[60px] xl:-translate-x-[60px]" : ""}`}>
        <p className="eyebrow">{label}</p>
        <h1 className="mt-2.5 text-[clamp(38px,12.3vw,48px)] font-bold leading-[1.04] tracking-[-0.04em] sm:mt-3.5 sm:text-[clamp(56px,11.6svh,92px)]">{white} <span className="block text-gold">{gold}</span></h1>
        <p className="mt-3.5 max-w-[330px] text-balance text-[16px] leading-[1.5] sm:mt-4 sm:max-w-[520px] sm:text-[clamp(18px,2.6svh,21px)]">{text}</p>
        <div className="mt-5 flex flex-col items-center gap-1 sm:mt-7 sm:flex-row sm:gap-3">{children}</div>
      </div>
    </main>
  );
}
/** The second, quiet button */
export const quiet = "inline-flex items-center px-4 py-3 text-[16px] font-medium text-ink underline-offset-4 hover:underline sm:text-[18px]";
