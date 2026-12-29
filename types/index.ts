export interface ArticleItem {
  id: string
  title: string
  excerpt: string
  description?: string
  publishedAt: string
  author: string
  readTime: number
  tags: string[]
  /** The big picture, also for shared links */
  imageUrl?: string
  covers?: Record<"share" | "card" | "list", { src: string; width: number; height: number }>
  /** Drawn by itself from the title */
  drawn?: boolean
  slug: string
  category?: string
  topic: string
}

export interface BlogCategory {
  name: string
  articles: ArticleItem[]
}
