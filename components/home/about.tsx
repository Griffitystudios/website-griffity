import Heading from "@/components/site/heading";
import { Count, InView } from "@/components/site/in-view";

// The Himalayan ridgeline from Figma. Each number stands on a peak.
const ridge =
  "0 224 28 193 64 199 101 164 130 171 165 142 191 146 216 181 236 176 263 211 285 220 308 183 331 180 344 129 373 125 390 86 417 88 435 127 463 124 479 158 505 165 526 129 552 122 572 70 586 65 612 30 634 55 662 101 680 118 706 173 727 191 749 168 770 169 792 135 814 140 838 114 864 118 885 154 905 146 926 183 947 185 972 151 991 143 1010 101 1028 95 1050 60 1070 64 1093 104 1117 105 1149 136 1168 145 1189 109 1208 99 1224 44 1252 43 1268 0 1301 12 1328 60 1349 69 1380 98 1412 115 1440 150"
    .split(" ")
    .map(Number);
const peaks = [[165, 142], [390, 86], [612, 30], [838, 114], [1050, 60], [1268, 0]];

// More mountains on both sides, for screens wider than the drawing
const numbersOf = (text: string) => text.split(" ").map(Number);
const wide = [
  ...numbersOf("-720 205 -684 172 -650 180 -606 120 -580 128 -548 88 -516 96 -486 150 -452 158 -410 205 -380 214 -342 176 -318 180 -282 128 -252 134 -226 108 -196 116 -160 172 -128 180 -92 226 -52 240 -24 232"),
  ...ridge,
  ...numbersOf("1472 196 1504 214 1540 178 1566 184 1602 126 1630 132 1662 92 1690 100 1724 152 1756 160 1796 212 1828 220 1866 180 1892 186 1930 136 1962 142 1990 118 2022 126 2056 178 2090 188 2126 226 2160 236"),
];

const line = (top: number, scale: number) => {
  let d = "";
  for (let i = 0; i < wide.length; i += 2) d += `${i ? "L" : "M"}${wide[i]} ${Math.round(top + wide[i + 1] * scale)}`;
  return d;
};
const main = line(176, 1);
const contours = [[218, 0.87], [262, 0.73], [309, 0.58], [352, 0.45], [394, 0.3]].map(([top, scale]) => line(top, scale));

type Numbers = { value: string; label: string }[];

function Ridge({ numbers, from, to, id, className }: { numbers: Numbers; from: number; to: number; id: string; className: string }) {
  const [x, width] = from === 0 && to === 6 ? [0, 1440] : from === 0 ? [40, 700] : [712, 700];
  const top = from === 0 && to === 6 ? 40 : 20;
  const height = 500 - top;
  return (
    <InView className={`relative ${className}`}>
      <svg viewBox={`${x} ${top} ${width} ${height}`} className={`draw block h-auto w-full text-gold ${width === 1440 ? "draw-wide overflow-visible" : ""}`} aria-hidden>
        <defs>
          <linearGradient id={`${id}-light`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#dba039" stopOpacity=".2" /><stop offset="1" stopColor="#dba039" stopOpacity="0" /></linearGradient>
          <linearGradient id={`${id}-fade`} x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stopColor="#fff" /><stop offset="1" stopColor="#000" /></linearGradient>
          <radialGradient id={`${id}-glow`}><stop stopColor="#dba039" stopOpacity=".75" /><stop offset="1" stopColor="#dba039" stopOpacity="0" /></radialGradient>
          <mask id={`${id}-mask`} maskUnits="userSpaceOnUse" x="-720" y="0" width="2880" height="500"><rect x="-720" width="2880" height="500" fill={`url(#${id}-fade)`} /></mask>
        </defs>
        <path d={`${main}V500H-720Z`} fill={`url(#${id}-light)`} />
        <g fill="none" stroke="currentColor" mask={`url(#${id}-mask)`} vectorEffect="non-scaling-stroke">
          {contours.map((d, i) => <path key={d} d={d} strokeOpacity={0.3 - i * 0.045} vectorEffect="non-scaling-stroke" />)}
        </g>
        <path d={main} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        {peaks.slice(from, to).map(([px, py]) => (
          <g key={px}><circle cx={px} cy={176 + py} r={width > 1000 ? 28 : 34} fill={`url(#${id}-glow)`} className="glow" style={{ animationDelay: `${px}ms` }} /><circle cx={px} cy={176 + py} r={width > 1000 ? 4.5 : 7} fill="currentColor" /></g>
        ))}
      </svg>
      <div>
        {numbers.slice(from, to).map((n, i) => {
          const [px, py] = peaks[from + i];
          const wait = 250 + ((px - x) / width) * 1500; // when the line reaches this peak
          return (
            <div key={n.label} className="absolute -translate-x-1/2 -translate-y-full" style={{ left: `${((px - x) / width) * 100}%`, top: `${((176 + py - top) / height) * 100}%` }}>
              <dl className="rise flex flex-col-reverse items-center whitespace-nowrap pb-3 text-center xl:pb-8" style={{ transitionDelay: `${wait}ms` }}>
              <dt className="text-[12px] font-semibold text-label md:text-[13px] xl:text-[16px]">{n.label}</dt>
              <dd className="text-[42px] font-light leading-[1.05] md:text-[40px] xl:text-[64px]"><Count value={n.value} delay={wait} /></dd>
              </dl>
            </div>
          );
        })}
      </div>
    </InView>
  );
}

export default function About({ white, gold, text, numbers }: { white: string; gold: string; text: string; numbers: Numbers }) {
  return (
    <section id="about" className="overflow-hidden pt-16 md:pt-24 xl:pt-[130px]">
      <InView amount={0.4} className="wrap grid items-end gap-6 md:grid-cols-[auto_1fr] md:gap-12 xl:grid-cols-[1fr_480px]">
        <Heading label="01-ABOUT US" className="rise" gold={gold}>{white}<br /></Heading>
        <p className="rise text-[17px] leading-[1.6] md:text-[18px] xl:text-[21px]" style={{ transitionDelay: "180ms" }}>
          {text}
        </p>
      </InView>
      <Ridge numbers={numbers} id="r1" from={0} to={6} className="mx-auto mt-14 hidden max-w-[1920px] md:block xl:mt-6" />
      <Ridge numbers={numbers} id="r2" from={0} to={3} className="mt-2 md:hidden" />
      <Ridge numbers={numbers} id="r3" from={3} to={6} className="-mt-6 md:hidden" />
    </section>
  );
}
