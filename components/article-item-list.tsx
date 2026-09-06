"use client"

import { useMemo, useState } from "react"
import Link from "next/link"

import type { ArticleItem } from "@/types"

interface Props {
  articles: ArticleItem[]
}

function getCategory(article: ArticleItem): string {
  return article.tags?.[0] ?? "Uncategorized"
}

function formatDate(dateStr: string): string {
  return new Date(dateStr)
    .toLocaleDateString("en-US", { month: "short", day: "2-digit" })
    .toUpperCase()
}

const ArticleItemList = ({ articles }: Props) => {
  // Build category list dynamically from real article tags
  const categories = useMemo(() => {
  const seen = new Set<string>()
  articles.forEach((a) => seen.add(getCategory(a)))
  const sorted = Array.from(seen).sort().slice(0, 5) // limit to 5 categories
  return ["All", ...sorted]
}, [articles])

  const [active, setActive] = useState("All")

  const filtered = useMemo(() => {
    if (active === "All") return articles
    return articles.filter(
      (a) => getCategory(a).toLowerCase() === active.toLowerCase()
    )
  }, [articles, active])

  return (
    <section className="flex flex-col gap-10">
      {/* Filter bar */}
     {/* Mobile: dropdown */}
<div className="sm:hidden">
  <select
    value={active}
    onChange={(e) => setActive(e.target.value)}
    className="w-full font-poppins text-sm uppercase tracking-wide bg-transparent border border-white/10 rounded-md px-4 py-3 text-slate-200"
  >
    {categories.map((cat) => (
      <option key={cat} value={cat} className="bg-background text-slate-900">
        {cat}
      </option>
    ))}
  </select>
</div>

{/* Desktop: wrapped pills */}
<div className="hidden sm:flex flex-wrap items-center gap-x-6 gap-y-3 pb-4 border-b border-white/10 font-poppins text-sm lg:text-lg tracking-wide">
  {categories.map((cat) => (
    <button
      key={cat}
      onClick={() => setActive(cat)}
      className={`relative pb-2 uppercase transition-colors ${
        active === cat ? "text-primary" : "text-[898F91] hover:text-[#898F91]"
      }`}
    >
      {cat}
      {active === cat && (
        <span className="absolute left-0 right-0 -bottom-px h-[2px] bg-primary" />
      )}
    </button>
  ))}
</div>

      {/* Grid: 1 col mobile, 2 col md+ (matches Figma) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-14">
        {filtered.map((article) => (
          <Link
            key={article.slug}
            href={`/blogs/${article.slug}`}
            className="group block"
          >
            {/* Image */}
            <div className="relative w-full aspect-[4/3] mb-5 overflow-hidden bg-slate-200/90">
              {article.imageUrl ? (
                <img
                  src={article.imageUrl}
                  alt={article.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              ) : null}
            </div>

            {/* Category */}
            <span className="font-poppins text-[11px] tracking-[0.15em] text-primary uppercase">
              {getCategory(article)}
            </span>

            {/* Title */}
            <h3 className="font-poppins text-xl font-bold text-foreground mt-2 mb-2 leading-snug line-clamp-2 group-hover:text-primary transition-colors">
              {article.title}
            </h3>

            {/* Date · read time */}
            <p className="font-poppins text-[11px] tracking-wide text-slate-500 uppercase mb-3">
              {formatDate(article.publishedAt)} · {article.readTime} MIN READ
            </p>

            {/* Excerpt */}
            <p className="font-poppins text-sm text-[#898F91] leading-relaxed line-clamp-3">
              {article.excerpt}
            </p>
          </Link>
        ))}
      </div>

      {filtered.length === 0 && (
        <p className="font-poppins text-slate-500 text-center py-20">
          No articles in this category yet.
        </p>
      )}
    </section>
  )
}

export default ArticleItemList