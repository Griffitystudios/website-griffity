import Image from "next/image";
import type { Img } from "@/lib/cms/media";

function Strip({ files, reverse, className }: { files: Img[]; reverse?: boolean; className: string }) {
  // The track moves by half its width, so a short list is repeated until it is long enough
  const row = files.length ? Array.from({ length: Math.max(files.length, Math.ceil(7 / files.length) * files.length) }, (_, i) => files[i % files.length]) : [];
  if (!row.length) return null;
  return (
    <div className={`film absolute left-[-6%] w-[112%] overflow-hidden py-[27px] md:py-[31px] ${className}`}>
      <div className={`film-track ${reverse ? "reverse" : ""}`}>
        {[...row, ...row].map((f, i) => (
          <Image key={i} src={f.src} alt="" width={420} height={300} className="mr-4 h-[104px] w-[150px] object-cover md:mr-9 md:h-[190px] md:w-[280px]" />
        ))}
      </div>
    </div>
  );
}

export default function FilmStrips({ strips: [one, two] }: { strips: Img[][] }) {
  if (!one.length && !two.length) return null;
  return (
    <section aria-hidden className="relative mt-16 h-[420px] overflow-hidden md:mt-20 md:h-[760px]">
      <Strip files={one} className="top-[50px] rotate-[6deg] md:top-[90px] md:rotate-[4deg]" />
      <Strip files={two} reverse className="top-[225px] -rotate-[10deg] md:top-[410px] md:-rotate-[7deg]" />
    </section>
  );
}
