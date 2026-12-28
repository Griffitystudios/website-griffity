import {remark} from "remark";
import remarkGfm from "remark-gfm";   
import html from "remark-html";




export async function getArticleData(
  slug: string
): Promise<(ArticleItem & { content: string; category?: string; slug?: string }) | null> {
  const fileNames = fs.readdirSync(articlesDirectory);

  let matched: { fileName: string; fileContents: string; matterResult: ReturnType<typeof matter> } | null = null;

  for (const fileName of fileNames) {
    const idFromFile = fileName.replace(/\.md$/, "");
    const fullPath = path.join(articlesDirectory, fileName);
    const fileContents = fs.readFileSync(fullPath, "utf-8");
    const matterResult = matter(fileContents);
    const slugField = matterResult.data.slug || idFromFile;

    if (slugField === slug || idFromFile === slug || fileName.includes(slug)) {
      matched = { fileName, fileContents, matterResult };
      break;
    }
  }

  if (!matched) return null;

  const { fileName, fileContents, matterResult } = matched;
  const id = fileName.replace(/\.md$/, "");
  const slugField = matterResult.data.slug || id;

  // Excerpt: first paragraph after frontmatter
  const excerptMatch = fileContents.split("---")[2]?.match(/\n([^#\n][^\n]*)/);
  const excerpt = excerptMatch ? excerptMatch[1].trim() : "";

  // PublishedAt: use 'date' from frontmatter, fallback to empty string
  const publishedAt = matterResult.data.date || "";

  // Author: from frontmatter or default
  const author = matterResult.data.author || "Griffity Studios";

  // Read time: estimate by word count (200 words/minute)
  const contentMd = fileContents.replace(/^---[\s\S]*?---/, "").trim();
  const wordCount = contentMd.split(/\s+/).length;
  const readTime = Math.max(1, Math.round(wordCount / 200));

  // Tags: from frontmatter or empty array
  const tags = matterResult.data.tags || [];

  // imageUrl: from frontmatter or undefined
  const imageUrl = matterResult.data.imageUrl;

  // category from frontmatter if present
  const category = matterResult.data.category || "";

  // description
  const description = matterResult.data.description;

  // ✅ Parse markdown to HTML with GFM support
  const processedContent = await remark()
    .use(remarkGfm)   // 👈 enables tables, strikethrough, autolinks, task lists
    .use(html)
    .process(contentMd);

  const content = processedContent.toString();

  return {
    id,
    slug: slugField,
    title: matterResult.data.title || id,
    excerpt,
    publishedAt,
    description,
    author,
    readTime,
    tags,
    imageUrl,
    content,
    category,
  };
}

  
import fs from "fs"
import matter from "gray-matter"
import path from "path"


import type {ArticleItem} from "@/types"

const articlesDirectory = path.join(process.cwd(), "articles")

export const getSortedArticles = (): ArticleItem[] => {
  const fileNames = fs.readdirSync(articlesDirectory);

  const allArticlesData: ArticleItem[] = fileNames.map((fileName) => {
    const id = fileName.replace(/\.md$/, "");
    const fullPath = path.join(articlesDirectory, fileName);
    const fileContents = fs.readFileSync(fullPath, "utf-8");
    const matterResult = matter(fileContents);

    // Excerpt: first paragraph after frontmatter
    const excerptMatch = matterResult.content.match(/^([^#\s][^\n]*)/m);
    const excerpt = excerptMatch ? excerptMatch[1].trim() : "";

    // PublishedAt: use 'date' from frontmatter, fallback to empty string
    const publishedAt = matterResult.data.date || "";

    // Author: from frontmatter or default
    const author = matterResult.data.author || "Griffity Studios";

    // Read time: estimate by word count (200 words/minute)
    const content = matterResult.content;
    const wordCount = content.split(/\s+/).length;
    const readTime = Math.max(1, Math.round(wordCount / 200));

    // Tags: from frontmatter or empty array
    const tags = matterResult.data.tags || [];

    // imageUrl: from frontmatter or undefined
    const imageUrl = matterResult.data.imageUrl;

    //Category: from frontmatter or undefined
    const category = matterResult.data.category || "";

    // Slug: prefer frontmatter slug, fallback to file id
    const slug = matterResult.data.slug || id;

    return {
      id,
      slug,
      title: matterResult.data.title || id,
      excerpt,
      publishedAt,
      author,
      readTime,
      tags,
      imageUrl,
      category,
    };
  });

  // Newest first
  return allArticlesData.sort((a, b) => (toDate(b.publishedAt)?.getTime() ?? 0) - (toDate(a.publishedAt)?.getTime() ?? 0));
};

/** Articles use both 2025-12-31 and 12-31-2025 (or 12/31/2025). This reads all of them. */
export function toDate(value: string): Date | null {
  const n = String(value).split(/[-/]/).map(Number);
  if (n.length !== 3 || n.some(Number.isNaN)) return null;
  const [y, m, d] = n[0] > 31 ? n : [n[2], n[0], n[1]];
  return new Date(Date.UTC(y, m - 1, d));
}

export const showDate = (value: string) =>
  toDate(value)?.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) ?? "";

export const isoDate = (value: string) => toDate(value)?.toISOString() ?? value;

export const getArticles = getSortedArticles;

export const topics = ["Tech", "Design", "Branding", "Marketing", "News"] as const;

/** The articles have 24 different categories. The website groups them into five. */
export function topicOf({ category = "" }: Pick<ArticleItem, "category">): (typeof topics)[number] {
  if (/company|industry|ranking/i.test(category)) return "News";
  if (/brand/i.test(category)) return "Branding";
  if (/seo|marketing|inspiration/i.test(category)) return "Marketing";
  if (/design/i.test(category)) return "Design";
  return "Tech";
}
