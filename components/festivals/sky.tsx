import type { Festival } from "@/lib/festivals/show";

/** What falls, floats or hangs over the first screen of the homepage. Only CSS moves it, so it costs phones almost nothing. */
export default function FestivalSky({ festival: { icon, bits, sky, motion, fixed } }: { festival: Festival }) {
  return (
    <div aria-hidden className="festival pointer-events-none absolute inset-0 overflow-hidden" style={icon.colours}>
      {/* The sun or a moon only by day: the night video has its own moon */}
      {fixed.map((f, i) =>
        f.wide ? <svg key={i} viewBox="0 0 1440 80" fill="none" className="absolute left-1/2 top-0 w-[max(100%,1100px)] -translate-x-1/2 overflow-visible" dangerouslySetInnerHTML={{ __html: f.svg }} />
          : <svg key={i} width="1" height="1" fill="none" className={`festival-fixed ${f.hang ? "festival-hang" : f.spark ? "festival-spark" : "light-only"}`} style={{ left: `${f.x! / 14.4}%`, top: f.hang ? 0 : `${(f.y! / 7.89).toFixed(1)}%`, "--n": i } as React.CSSProperties}><g dangerouslySetInnerHTML={{ __html: f.svg }} /></svg>
      )}
      {sky.map(([bit, x, y, size, turn, strength], i) => (
        <span key={i} className={`festival-bit festival-${motion}`} style={{ "--x": x, "--y": y, "--n": i % 7, "--turn": `${turn}deg`, opacity: strength } as React.CSSProperties}>
          <svg width="1" height="1" fill="none"><g transform={`scale(${size})`} dangerouslySetInnerHTML={{ __html: bits[bit].replace(/(id="|url\(#)/g, `$1${i}-`) }} /></svg>
        </span>
      ))}
    </div>
  );
}
