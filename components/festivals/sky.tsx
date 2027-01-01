import type { Festival } from "@/lib/festivals/show";
import FestivalIcon from "./icon";
import FestivalScene from "./scene";

const layer = "festival pointer-events-none absolute inset-x-0 overflow-hidden";

/** Garland, flags or lights over the full width */
function Strings({ festival }: { festival: Festival }) {
  return festival.fixed.filter((f) => f.wide).map((f, i) => <svg key={i} viewBox="0 0 1440 80" fill="none" className="absolute left-1/2 top-0 w-[max(100%,1100px)] -translate-x-1/2 overflow-visible" dangerouslySetInnerHTML={{ __html: f.svg }} />);
}

function Pieces({ festival: { bits, sky, motion } }: { festival: Festival }) {
  return sky.map(([bit, x, y, size, turn, strength], i) => (
    <span key={i} className={`festival-bit festival-${typeof motion === "string" ? motion : motion[bit]}`} style={{ "--x": x, "--y": y, "--n": i % 7, "--turn": `${turn}deg`, opacity: strength } as React.CSSProperties}>
      <svg width="1" height="1" fill="none"><g transform={`scale(${size})`} dangerouslySetInnerHTML={{ __html: bits[bit].replace(/(id="|url\(#)/g, `$1${i}-`) }} /></svg>
    </span>
  ));
}

/** What falls, floats or hangs over the first screen of the homepage. Only CSS moves it, so it costs phones almost nothing. */
export default function FestivalSky({ festival }: { festival: Festival }) {
  return (
    <div aria-hidden className={`${layer} inset-y-0`} style={festival.icon.colours}>
      <Strings festival={festival} />
      {/* The sun or a moon only by day: the night video has its own moon */}
      {festival.fixed.map((f, i) => !f.wide && <svg key={i} width="1" height="1" fill="none" className={`festival-fixed ${f.hang ? "festival-hang" : f.spark ? "festival-spark" : "light-only"}`} style={{ left: `${f.x! / 14.4}%`, top: f.hang ? 0 : `${(f.y! / 7.89).toFixed(1)}%`, "--n": i } as React.CSSProperties}><g dangerouslySetInnerHTML={{ __html: f.svg }} /></svg>)}
      <Pieces festival={festival} />
    </div>
  );
}

/** Hangs from the bar at the top while you scroll. Only for festivals with a garland, flags or lights. */
export function FestivalStrings({ festival }: { festival: Festival }) {
  return festival.fixed.some((f) => f.wide) ? <div aria-hidden className={`${layer} top-0 h-[100px]`} style={festival.icon.colours}><Strings festival={festival} /></div> : null;
}

/** The moving pieces behind a page. They stay on the screen while it scrolls. */
export function FestivalBack({ festival, calm }: { festival: Festival; calm?: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div className="sticky top-0 h-[100svh]"><div className={`${layer} inset-y-0 ${calm ? "opacity-40" : "opacity-75"}`} style={festival.icon.colours}><Pieces festival={festival} /></div></div>
    </div>
  );
}

/** The moving pieces over the picture at the top of a page. With `dark` the garland comes with it, in its night colours. */
export function FestivalTop({ festival, dark }: { festival: Festival; dark?: boolean }) {
  return <div aria-hidden className={`${layer} inset-y-0 ${dark ? "festival-night" : ""}`} style={festival.icon.colours}>{dark && <Strings festival={festival} />}<Pieces festival={festival} /></div>;
}

/** The drawing that stands on the footer, with Amber beside it */
export function FestivalEnd({ festival }: { festival: Festival }) {
  return festival.amber ? <FestivalScene icon={festival.end} amber={festival.amber} className="mx-auto w-[300px] md:w-[400px]" /> : <FestivalIcon icon={festival.end} className="relative mx-auto w-[240px] md:w-[300px]" />;
}

/** The rest of the homepage: the same pieces keep moving behind the text and pictures, and the drawing stands on the footer. */
export function FestivalPage({ festival, children }: { festival: Festival | null; children: React.ReactNode }) {
  if (!festival) return children;
  return (
    <div className="relative">
      <FestivalBack festival={festival} />
      <div className="relative">
        {children}
        <FestivalEnd festival={festival} />
      </div>
    </div>
  );
}
