export interface ArticleItem {
  id: string
  title: string
  excerpt: string
  description?: string
  publishedAt: string
  author: string
  readTime: number
  tags: string[]
  imageUrl?: string
  slug: string
  category?: string
  topic: string
}

export interface BlogCategory {
  name: string
  articles: ArticleItem[]
}
