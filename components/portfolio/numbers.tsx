import { Count, InView } from "@/components/site/in-view";
import { shapeOf, type Shape } from "@/lib/number-shape";
import css from "./numbers.module.css";

const C = 200, R = 196;
const f = (n: number) => Math.round(n * 10) / 10;
const shape = "rgb(var(--shape))";
const vars = (v: Record<string, string | number>) => v as React.CSSProperties;

/** Marks around the dial. Every sixth is longer. */
const marks = Array.from({ length: 72 }, (_, i) => { const a = (i / 72) * 2 * Math.PI, r = i % 6 ? 182 : 168; return `M${f(C + Math.sin(a) * 192)} ${f(C - Math.cos(a) * 192)}L${f(C + Math.sin(a) * r)} ${f(C - Math.cos(a) * r)}`; }).join("");
/** Dots like the seeds of a sunflower, for a number too large to count */
const seeds = Array.from({ length: 260 }, (_, i) => { const r = 190 * Math.sqrt((i + 0.5) / 260), a = i * 2.39996; return [f(C + r * Math.cos(a)), f(C + r * Math.sin(a))]; });

function Drawing({ s }: { s: Shape }) {
  switch (s.kind) {
    case "fill": return s.part < 1 ? <circle cx={C} cy={C} r={R - 1} stroke={shape} strokeWidth="2" /> : null;
    case "turn": return <>
      <path d={marks} stroke="rgb(var(--soft))" strokeWidth="2" strokeLinecap="round" />
      <path className={css.arc} d={`M${C} ${C - R + 4}a${R - 4} ${R - 4} 0 1 1 0 ${2 * (R - 4)}a${R - 4} ${R - 4} 0 1 1 0 ${-2 * (R - 4)}`} pathLength={100} stroke={shape} strokeWidth="8" />
      <g className={css.point}><circle cx={C} cy={C - R + 4} r="10" fill="rgb(var(--point))" stroke="rgb(var(--page))" strokeWidth="3" /></g>
    </>;
    case "empty": return <circle cx={C} cy={C} r={R - 1} stroke="rgb(var(--soft))" strokeWidth="2.4" strokeDasharray="3 11" strokeLinecap="round" />;
    case "ring": return <circle cx={C} cy={C} r={R - 2} stroke={shape} strokeWidth="4" />;
    case "times": return Array.from({ length: s.n }, (_, k) => s.n - k).map((i) => { const r = (R * i) / s.n; return <circle key={i} className={css.big} style={vars({ "--i": i - 1 })} cx={C} cy={C + R - r} r={r} fill={shape} opacity={i === 1 ? 1 : f(0.25 + 0.5 * (1 - (i - 1) / s.n))} />; });
    case "grow": { const r = Math.max(14, R * Math.sqrt(s.from)); return <><circle className={css.big} style={vars({ "--i": 1 })} cx={C} cy={C} r={R} fill={shape} opacity=".3" /><circle className={css.big} style={vars({ "--i": 0 })} cx={C} cy={C + R - r} r={r} fill={shape} /></>; }
    case "dots": {
      const wide = Math.ceil(Math.sqrt(s.n)), high = Math.ceil(s.n / wide), step = Math.min(120, 330 / wide), r = step * 0.34;
      return Array.from({ length: s.n }, (_, i) => <circle key={i} className={css.dot} style={vars({ "--i": i, "--step": `${Math.round(1100 / s.n)}ms` })} cx={f(C + ((i % wide) - (wide - 1) / 2) * step)} cy={f(C + (Math.floor(i / wide) - (high - 1) / 2) * step)} r={f(r)} fill={shape} />);
    }
    case "many": return seeds.map(([x, y], i) => <circle key={i} className={css.dot} style={vars({ "--i": i, "--step": "5ms" })} cx={x} cy={y} r="7" fill={shape} />);
  }
}

/** Up to three numbers. Each one is drawn as what it means, and that is chosen from the number itself. */
export default function Numbers({ list }: { list: { value: string; label: string }[] }) {
  const all = list.map((r) => ({ ...r, value: r.value.trim(), shape: shapeOf(r.value) }));
  // The number stands inside when every shape has room for it, otherwise under all of them, so they stay in line
  const inside = all.every((r) => ["fill", "turn", "empty", "ring"].includes(r.shape.kind) && r.value.length <= 9);
  return (
    <ul className={`${css.numbers} mx-auto flex flex-col items-center gap-12 md:flex-row md:items-start md:justify-center md:gap-8 xl:gap-14`}>
        {all.map((r, i) => {
          const letters = Math.max(1, r.value.length);
          return (
            <li key={i} className="w-full max-w-[280px] md:max-w-[380px] md:flex-1" style={vars({ "--d": `${i * 180}ms`, "--letters": letters, "--part": "part" in r.shape ? r.shape.part : 0 })}><InView amount={0.35} className="flex flex-col items-center text-center">
              <div className={`${css.square} relative aspect-square w-full`}>
                <svg aria-hidden viewBox="0 0 400 400" fill="none" className={css.drawing}><Drawing s={r.shape} /></svg>
                {inside && <p className={css.value}><Count value={r.value} delay={i * 180} /></p>}
                {r.shape.kind === "fill" && <div aria-hidden className={css.fill}>{inside && <span className={css.value}><Count value={r.value} delay={i * 180} /></span>}</div>}
              </div>
              {!inside && <p className="mt-6 text-[44px] font-medium leading-[1.1] tracking-[-0.035em] md:text-[42px] xl:mt-8 xl:text-[64px]"><Count value={r.value} delay={i * 180} /></p>}
              {r.label && <p className={`max-w-[320px] text-balance text-[17px] font-medium leading-[1.4] md:text-[16px] xl:text-[20px] ${inside ? "mt-6 xl:mt-8" : "mt-2 text-soft"}`}>{r.label}</p>}
            </InView></li>
          );
        })}
    </ul>
  );
}
