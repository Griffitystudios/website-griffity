import type { ArticleItem } from "@/types";
import { groq } from "next-sanity";
import { toHTML } from "@portabletext/to-html";

import { client } from "@/sanity/lib/client";
import { urlFor } from "@/sanity/lib/image";

const BLOG_POST_LIST_QUERY = groq`
*[_type == "post" && defined(slug.current)] | order(publishedAt desc, _createdAt desc) {
  _id,
  title,
  "slug": slug.current,
  "excerpt": coalesce(excerpt, ""),
  publishedAt,
  "author": author->name,
  "tags": categories[]->title,
  "imageUrl": mainImage.asset->url,
  "category": categories[0]->title,
  body
}
`;

const BLOG_POST_BY_SLUG_QUERY = groq`
*[_type == "post" && slug.current == $slug][0] {
  _id,
  title,
  "slug": slug.current,
  "excerpt": coalesce(excerpt, ""),
  publishedAt,
  "author": author->name,
  "tags": categories[]->title,
  "imageUrl": mainImage.asset->url,
  "category": categories[0]->title,
  body
}
`;

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

const renderTable = (value: { rows?: Array<{ cells?: string[] }> }) => {
  const rows = value.rows ?? [];

  if (!rows.length) {
    return "";
  }

  const body = rows
    .map((row) => {
      const cells = row.cells ?? [];
      const cellsMarkup = cells
        .map((cell) => `<td>${escapeHtml(cell ?? "")}</td>`)
        .join("");

      return `<tr>${cellsMarkup}</tr>`;
    })
    .join("");

  return `<table class="not-prose w-full overflow-hidden rounded-xl border border-slate-700/50 my-8"><tbody>${body}</tbody></table>`;
};

const serializePortableText = async (body: unknown[] | null | undefined) => {
  if (!body?.length) {
    return "";
  }

  return toHTML(body as any, {
    components: {
      block: {
        normal: ({ children }: { children?: string }) => `<p>${children ?? ""}</p>`,
        h1: ({ children }: { children?: string }) => `<h1>${children ?? ""}</h1>`,
        h2: ({ children }: { children?: string }) => `<h2>${children ?? ""}</h2>`,
        h3: ({ children }: { children?: string }) => `<h3>${children ?? ""}</h3>`,
        h4: ({ children }: { children?: string }) => `<h4>${children ?? ""}</h4>`,
        h5: ({ children }: { children?: string }) => `<h5>${children ?? ""}</h5>`,
        h6: ({ children }: { children?: string }) => `<h6>${children ?? ""}</h6>`,
        blockquote: ({ children }: { children?: string }) => `<blockquote>${children ?? ""}</blockquote>`,
      },
      marks: {
        strong: ({ children }: { children?: string }) => `<strong>${children ?? ""}</strong>`,
        em: ({ children }: { children?: string }) => `<em>${children ?? ""}</em>`,
        underline: ({ children }: { children?: string }) => `<u>${children ?? ""}</u>`,
        code: ({ children }: { children?: string }) => `<code>${children ?? ""}</code>`,
        link: ({ children, value }: { children?: string; value?: { href?: string } }) => {
          const href = value?.href ? escapeHtml(value.href) : "#";
          return `<a href="${href}" target="_blank" rel="noreferrer noopener">${children ?? ""}</a>`;
        },
      },
      types: {
        image: ({ value }: { value?: { asset?: unknown; alt?: string } }) => {
          const src = value?.asset ? urlFor(value as any).url() : "";
          const alt = value?.alt ? escapeHtml(value.alt) : "";
          return `<figure class="my-8"><img src="${src}" alt="${alt}" class="rounded-2xl border border-slate-700/50 shadow-2xl" /></figure>`;
        },
        code: ({ value }: { value?: { code?: string; language?: string } }) => {
          const code = escapeHtml(value?.code ?? "");
          const language = escapeHtml(value?.language ?? "typescript");
          return `<pre class="overflow-x-auto rounded-xl border border-slate-700/50 bg-slate-950/70 p-4 my-8"><code class="language-${language}">${code}</code></pre>`;
        },
        divider: () => `<hr class="my-8 border-slate-700/50" />`,
        table: ({ value }: { value?: { rows?: Array<{ cells?: string[] }> } }) => renderTable(value ?? {}),
      },
    },
  });
};

const getReadTime = (content?: string) => {
  const wordCount = (content ?? "").trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(wordCount / 200));
};

const mapPostToArticle = (post: any): ArticleItem => ({
  id: post._id,
  title: post.title,
  excerpt: post.excerpt ?? "",
  publishedAt: post.publishedAt ?? "",
  author: post.author ?? "Griffity Studios",
  readTime: post.readTime ?? getReadTime(post.excerpt ?? ""),
  tags: Array.isArray(post.tags) ? post.tags : [],
  imageUrl: post.imageUrl,
  slug: post.slug,
  category: post.category,
});

export async function getArticleData(
  slug: string,
): Promise<(ArticleItem & { content: string; category?: string; slug?: string }) | null> {
  const post = await client.fetch(BLOG_POST_BY_SLUG_QUERY, { slug });

  if (!post) {
    return null;
  }

  const article = mapPostToArticle(post);
  const content = await serializePortableText(post.body);
  const readTime = getReadTime(content);

  return {
    ...article,
    readTime,
    description: article.excerpt,
    content,
    category: article.category,
  };
}

export const getSortedArticles = async (): Promise<ArticleItem[]> => {
  const posts = await client.fetch(BLOG_POST_LIST_QUERY);

  return (posts ?? [])
    .map(mapPostToArticle)
    .sort((a: ArticleItem, b: ArticleItem) => {
      const timeA = new Date(a.publishedAt).getTime();
      const timeB = new Date(b.publishedAt).getTime();
      return timeB - timeA;
    });
};