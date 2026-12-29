"use client";

import { useEffect, useRef } from "react";

type Step = { title: string; text: string };
const GOLD = "#dba039", DEEP = "#b97f22", SOFT = "rgb(var(--soft))", PAGE = "rgb(var(--page))", INK = "rgb(var(--ink))";

/** The gold line itself. It is measured as 1 long, so it can be drawn bit by bit. */
const Line = ({ d, wide = 3 }: { d: string; wide?: number }) => <path data-line pathLength={1} d={d} stroke={GOLD} strokeWidth={wide} strokeLinecap="round" strokeLinejoin="round" />;
const Thin = ({ d, colour = SOFT, wide = 2.5 }: { d: string; colour?: string; wide?: number }) => <path d={d} stroke={colour} strokeWidth={wide} strokeLinecap="round" strokeLinejoin="round" />;
/** What appears inside a drawing once its line is there */
const More = ({ children }: { children: React.ReactNode }) => <g data-more className="transition-opacity duration-500">{children}</g>;
const dots = (list: number[][], r: number, colour = GOLD) => list.map(([x, y]) => <circle key={x} cx={x} cy={y} r={r} fill={colour} />);
const handles = (list: number[][], s: number) => list.map(([x, y]) => <rect key={`${x} ${y}`} x={x - s} y={y - s} width={2 * s} height={2 * s} rx={1.5} fill={PAGE} stroke={GOLD} strokeWidth={2} />);
const Pointer = ({ at }: { at: string }) => <path transform={at} d="M0 0V24L6.5 18L11 28L15.5 26L11 16.5H19.5Z" fill={INK} stroke={PAGE} strokeWidth={2} strokeLinejoin="round" />;
const Plane = ({ at }: { at: string }) => <g data-more className="transition-opacity duration-500"><g transform={at}><g data-plane><path d="M0 0L-50 -21L-38 0Z" fill={GOLD} /><path d="M0 0L-38 0L-50 21Z" fill={DEEP} /></g></g></g>;

/** Wide screens: one drawing with the ground at 262. On very wide ones the line starts at the edge of the screen. */
const desk = [
  <><Line d="M-20 262H84L104 214H92Q66 214 66 188V122Q66 96 92 96H200Q226 96 226 122V188Q226 214 200 214H140L84 262" /><More>{dots([[118, 155], [146, 155], [174, 155]], 5)}</More></>,
  <><Line d="M84 262H545V128L509 92H401V262" /><More><Thin d="M509 92V128H545" colour={GOLD} wide={2} /><Thin d="M425 152H480M425 176H521M425 200H505" /><Thin d="M492 230L501 239L519 219" colour={GOLD} wide={3.5} /></More></>,
  <><Line d="M545 262H932V106H736V262" /><More><Thin d="M736 134H932" colour={GOLD} wide={2} />{dots([[752, 120], [763, 120], [774, 120]], 3, SOFT)}<rect x={758} y={154} width={80} height={86} rx={5} stroke={SOFT} strokeWidth={2.5} /><Thin d="M758 222L784 194L804 214L816 203L838 224" /><Thin d="M858 160H912M858 180H896" /><rect x={858} y={206} width={48} height={20} rx={5} fill={GOLD} />{handles([[736, 106], [932, 106], [736, 262], [932, 262]], 5)}<Pointer at="translate(894 214)" /></More></>,
  <><Line d="M932 262H1050C1150 262 1206 226 1194 176C1184 136 1126 142 1132 186C1139 236 1236 212 1296 126" /><Plane at="translate(1328 82) rotate(-53) scale(1.15)" /></>,
];
/** Phones: one drawing for each step, and `end` is where the line goes down to the next one */
const phone = [
  { end: 98, art: <><Line wide={2.5} d="M50 -30V0H44Q26 0 26 18V56Q26 74 44 74H48L50 98L70 74H108Q126 74 126 56V18Q126 0 108 0H50" /><More>{dots([[58, 37], [76, 37], [94, 37]], 3.5)}</More></> },
  { end: 96, art: <><Line wide={2.5} d="M50 0H98L120 22V96H32V0H50" /><More><Thin d="M98 0V22H120" colour={GOLD} wide={1.8} /><Thin d="M46 34H82M46 50H106M46 66H94" wide={2} /><Thin d="M88 80L94 86L106 72" colour={GOLD} wide={2.8} /></More></> },
  { end: 80, art: <><Line wide={2.5} d="M50 0H126V80H26V0H50" /><More><Thin d="M26 16H126" colour={GOLD} wide={1.8} /><rect x={38} y={26} width={38} height={42} rx={3} stroke={SOFT} strokeWidth={2} /><Thin d="M86 30H114M86 41H106" wide={2} /><rect x={86} y={54} width={28} height={12} rx={3} fill={GOLD} />{handles([[26, 0], [126, 0], [26, 80], [126, 80]], 4)}<Pointer at="translate(106 58) scale(.8)" /></More></> },
  { end: 0, art: <><Line wide={2.5} d="M50 0V4C50 64 92 76 108 36" /><Plane at="translate(125 -6) rotate(-66) scale(.72)" /></> },
];

const Words = ({ step, i, big }: { step: Step; i: number; big?: boolean }) => (
  <>
    <p aria-hidden className={`font-semibold text-label ${big ? "text-[16px]" : "text-[14px]"}`}>0{i + 1}</p>
    <h3 className={`font-semibold leading-[1.3] tracking-[-0.02em] ${big ? "mt-1.5 text-[28px] xl:text-[32px]" : "mt-0.5 text-[23px]"}`}>{step.title}</h3>
    <p className={`leading-[1.5] text-soft ${big ? "mt-1.5 text-[16px] xl:text-[18px]" : "mt-0.5 text-[15px]"}`}>{step.text}</p>
  </>
);

/** One gold line that draws the whole project while the visitor scrolls: talk, quotation, make, launch. */
export default function HowWeWork({ title, steps }: { title: string; steps: Step[] }) {
  const root = useRef<HTMLElement>(null);
  const four = steps.length === 4;

  useEffect(() => {
    const el = root.current!;
    if (!four || matchMedia("(prefers-reduced-motion: reduce)").matches || el.getBoundingClientRect().bottom < 0) return;
    const drawing = [...el.querySelectorAll<HTMLElement>("[data-way]")].find((x) => x.offsetParent !== null);
    if (!drawing) return;
    const down = drawing.dataset.way === "down";
    const parts = [...drawing.querySelectorAll<HTMLElement>("[data-part]")].map((part) => ({
      lines: [...part.querySelectorAll<SVGPathElement>("[data-line]")], rest: part.querySelector<HTMLElement>("[data-rest]"), more: [...part.querySelectorAll<SVGElement>("[data-more]")], plane: part.querySelector<SVGElement>("[data-plane]"),
    }));
    const words = [...drawing.querySelectorAll<HTMLElement>("[data-words]")];
    const first = parts[0].lines[0];
    if (!down) first.setAttribute("d", first.getAttribute("d")!.replace(/^M-?\d+/, `M${-Math.round(Math.max(0, (innerWidth - 1440) / 2) + 20)}`));

    let [shown, frame, last] = [0, 0, 0];
    const paint = () => {
      parts.forEach((part, i) => {
        const p = Math.min(1, Math.max(0, shown * 4 - i));
        // On phones the last fifth of each part is the way down to the next step
        const own = part.rest ? Math.min(1, p / 0.8) : p;
        part.lines.forEach((l) => { l.style.strokeDasharray = own < 1 ? `${own} 2` : ""; l.style.opacity = own > 0.004 ? "" : "0"; });
        if (part.rest) part.rest.style.transform = `scaleY(${Math.max(0, (p - 0.8) / 0.2)})`;
        part.more.forEach((m) => { m.style.opacity = own > (part.plane ? 0.97 : 0.8) ? "" : "0"; });
        if (part.plane) { part.plane.style.transition = "transform .7s cubic-bezier(.2,.8,.3,1)"; part.plane.style.transform = own > 0.97 ? "" : "translate(-46px, 0)"; }
        words[i].style.opacity = p > 0.04 ? "" : "0.22";
      });
    };
    const goal = () => {
      const box = drawing.getBoundingClientRect();
      // Wide: from the moment the drawing comes in until it stands in the middle. Phone: the line follows the reader.
      return down ? (innerHeight * 0.72 - box.top) / box.height : (innerHeight * 0.92 - box.top) / (innerHeight * 0.5);
    };
    const tick = (now: number) => {
      const wanted = Math.min(1, goal());
      const step = Math.min(64, now - last) / 1000;
      last = now;
      if (wanted > shown) { shown = Math.min(wanted, shown + step * Math.max(0.28, (wanted - shown) * 1.6)); paint(); }
      frame = shown < 1 && wanted > shown ? requestAnimationFrame(tick) : 0;
      if (shown >= 1) stop();
    };
    const wake = () => { if (!frame && shown < 1) { last = performance.now(); frame = requestAnimationFrame(tick); } };
    const stop = () => { removeEventListener("scroll", wake); removeEventListener("resize", finish); };
    // Another width can mean the other drawing, so show everything
    const width = innerWidth;
    const finish = () => { if (innerWidth === width) return wake(); cancelAnimationFrame(frame); shown = 1; paint(); stop(); };
    paint();
    wake();
    addEventListener("scroll", wake, { passive: true });
    addEventListener("resize", finish);
    return () => { stop(); cancelAnimationFrame(frame); shown = 1; paint(); };
  }, [four]);

  const words = title.trim().replace(/[.!]$/, "").split(" ");
  const gold = words.length > 1 ? words.pop()! : "";
  const light = "transition-opacity duration-700";
  return (
    <section ref={root} className="pt-16 md:pt-24 xl:pt-[130px]">
      <div className="wrap">
        <p className="eyebrow">[HOW WE WORK]</p>
        <h2 className="mt-1 text-[36px] font-bold leading-[1.08] tracking-[-0.04em] md:text-[54px] xl:text-[72px] xl:leading-[1.1]">{words.join(" ")} {gold && <span className="text-gold">{gold}.</span>}</h2>
      </div>
      {four ? (
        <>
          <div data-way="across" className="relative mx-auto hidden max-w-[1440px] lg:block">
            <svg aria-hidden viewBox="0 0 1440 300" fill="none" className="-mt-2 block w-full overflow-visible">{desk.map((art, i) => <g key={i} data-part>{art}</g>)}</svg>
            <ol className="relative">
              {/* Each text stands under its own drawing */}
              {steps.map((step, i) => <li key={i} data-words className={`${light} ${i ? "absolute top-0" : "relative"} w-[20.2%]`} style={{ left: `${4.583 + i * 23.264}%` }}><div className="pt-7"><Words step={step} i={i} big /></div></li>)}
            </ol>
          </div>
          <ol data-way="down" className="mt-9 px-6 md:px-12 lg:hidden">
            {steps.map((step, i) => (
              <li key={i} data-part className="relative min-h-[172px] pl-[128px]">
                <svg aria-hidden viewBox="0 0 150 100" fill="none" className="absolute -left-6 top-2 h-[100px] w-[150px] overflow-visible">{phone[i].art}</svg>
                {phone[i].end > 0 && <span aria-hidden data-rest className="absolute w-[2.5px] origin-top bg-gold" style={{ left: 24.75, top: phone[i].end + 8, bottom: -8 }} />}
                <div data-words className={`${light} max-w-[420px] pb-11`}><Words step={step} i={i} /></div>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <ol className="wrap mt-8 grid gap-x-7 gap-y-7 md:mt-12 md:grid-cols-2 md:gap-y-11 xl:grid-cols-4 xl:gap-x-8">
          {steps.map((step, i) => <li key={i} className="border-t border-line pt-4 md:pt-5"><Words step={step} i={i} big /></li>)}
        </ol>
      )}
    </section>
  );
}
