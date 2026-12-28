import Image from "next/image";
import type { ArticleItem } from "@/types";
import { LogoMark } from "./icons";

/** Article picture, or the gold "g" on a plain background when there is none. */
export default function Cover({ article, sizes, className = "", priority }: { article: Pick<ArticleItem, "imageUrl">; sizes: string; className?: string; priority?: boolean }) {
  return (
    <div className={`relative overflow-hidden ${article.imageUrl ? "" : "border border-line"} bg-card ${className}`}>
      {article.imageUrl ? (
        <Image src={article.imageUrl} alt="" fill sizes={sizes} priority={priority} className="object-cover" />
      ) : (
        <LogoMark className="absolute left-1/2 top-1/2 h-[46%] w-auto -translate-x-1/2 -translate-y-1/2 text-gold" />
      )}
    </div>
  );
}
