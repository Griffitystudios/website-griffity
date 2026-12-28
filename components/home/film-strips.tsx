import Image from "next/image";

const W = "/images/works/";
const one = ["magazine", "bizcards", "calendar", "aitc", "socials", "wardrobe", "eureka"];
const two = ["felt-cactus", "mystique", "cards", "grizza", "ghutghut", "eureka", "wardrobe"];

function Strip({ files, reverse, className }: { files: string[]; reverse?: boolean; className: string }) {
  return (
    <div className={`film absolute left-[-6%] w-[112%] overflow-hidden py-[27px] md:py-[31px] ${className}`}>
      <div className={`film-track ${reverse ? "reverse" : ""}`}>
        {[...files, ...files].map((f, i) => (
          <Image key={i} src={`${W}${f}.jpg`} alt="" width={420} height={300} className="mr-4 h-[104px] w-[150px] object-cover md:mr-9 md:h-[190px] md:w-[280px]" />
        ))}
      </div>
    </div>
  );
}

export default function FilmStrips() {
  return (
    <section aria-hidden className="relative mt-16 h-[420px] overflow-hidden md:mt-20 md:h-[760px]">
      <Strip files={one} className="top-[50px] rotate-[6deg] md:top-[90px] md:rotate-[4deg]" />
      <Strip files={two} reverse className="top-[225px] -rotate-[10deg] md:top-[410px] md:-rotate-[7deg]" />
    </section>
  );
}
