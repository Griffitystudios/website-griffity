import Image from "next/image";
import type { ArticleItem } from "@/types";
import { LogoMark } from "./icons";

/** Article picture, or the gold "g" on a plain background when there is none. The words of a drawn one stay in view when it is cropped. */
export default function Cover({ article, shape = "card", sizes, className = "", priority }: { article: Pick<ArticleItem, "covers" | "drawn">; shape?: "share" | "card" | "list"; sizes: string; className?: string; priority?: boolean }) {
  const picture = article.covers?.[shape].src;
  return (
    <div className={`relative overflow-hidden ${picture ? "" : "border border-line"} bg-card ${className}`}>
      {picture ? (
        <Image src={picture} alt="" fill sizes={sizes} priority={priority} className={`object-cover ${article.drawn && shape === "card" ? "object-left-top" : ""}`} />
      ) : (
        <LogoMark className="absolute left-1/2 top-1/2 h-[46%] w-auto -translate-x-1/2 -translate-y-1/2 text-gold" />
      )}
    </div>
  );
}
