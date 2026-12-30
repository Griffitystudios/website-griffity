import Image from "next/image";
import type { Both } from "@/lib/content";

type Props = { of: Both; alt?: string; sizes: string; className?: string; priority?: boolean; /** Fills the box around it */ fill?: boolean; focus?: string };
/** A picture that can have a second version for light mode. The hidden one is not loaded. */
export default function Picture({ of, alt = "", sizes, className = "", priority, fill, focus }: Props) {
  const one = (img: Both["dark"], only: string) => <Image src={img} alt={alt} sizes={sizes} fill={fill} priority={priority && !of.light} placeholder={img.blurDataURL ? "blur" : "empty"} className={`${only} ${className}`} style={focus ? { objectPosition: focus } : undefined} />;
  return of.light ? <>{one(of.dark, "dark-only")}{one(of.light, "light-only")}</> : one(of.dark, "");
}

/** A screen or a paper inside a quiet box. Wide ones run out at the right, tall ones at the bottom. */
export function Stage({ of, alt, sizes, className = "" }: { of: Both; alt?: string; sizes: string; className?: string }) {
  const tall = of.dark.height > of.dark.width;
  return (
    <div className={`relative overflow-hidden rounded-[17px] border border-line bg-card ${className}`}>
      <div className={`absolute overflow-hidden border border-line bg-page ${tall ? "left-1/2 top-[9%] w-[min(50%,300px)] -translate-x-1/2 rounded-[14px] xl:rounded-[18px]" : "left-[7.5%] top-[10%] w-[122%] rounded-tl-[12px]"}`}><Picture of={of} alt={alt} sizes={sizes} className="h-auto w-full" /></div>
    </div>
  );
}
