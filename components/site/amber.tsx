/* eslint-disable @next/next/no-img-element */

/** Poses where she sits. Their file has room for a hat above her, and `--h` is how high she is without it. */
const sitting = ["sits", "folder", "paid", "done", "hello", "thanks", "letter"] as const;
const sizes = { headset: [129, 129], bar: [145, 118], calls: [156, 132], nap: [262, 158], sorry: [160, 122], look: [156, 126], hide: [156, 113], peek: [156, 113], birthday: [250, 270] } as const;
type Sitting = (typeof sitting)[number];

/** Amber, the dog of the team. Her clothes follow the festival by themselves. Set her height with [--h:…]. */
export default function Amber({ pose, alt = "", now, className = "" }: { pose: Sitting | keyof typeof sizes; alt?: string; /** On the first screen, so do not wait with loading it */ now?: boolean; className?: string }) {
  const sits = (sitting as readonly string[]).includes(pose);
  const [w, h] = sits ? [pose === "hello" ? 200 : 176, 290] : sizes[pose as keyof typeof sizes];
  return <img src={`/amber/${pose}.svg`} alt={alt} width={w} height={h} loading={now ? undefined : "lazy"} draggable={false} className={`pointer-events-none block w-auto max-w-none shrink-0 select-none ${sits ? "-mt-[calc(var(--h)*.2609)] h-[calc(var(--h)*1.2609)]" : "h-[var(--h)]"} ${className}`} />;
}
