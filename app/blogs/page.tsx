import type { Metadata } from "next";
import Image from "next/image";

import ArticleItemList from "@/components/article-item-list";
import type { ArticleItem } from "@/types";
import { getSortedArticles } from "@/lib/articles";
import { navConfig } from "@/config/nav";
import Nav from "@/components/nav/Nav";

export const metadata: Metadata = {
  title: "Blog | Tech Insights & Tutorials | Griffity Studios",
  description:
    "Latest insights, tutorials, and best practices in web development, branding, design, and technology from Griffity Studios.",
  keywords: [
    "blog",
    "web development",
    "branding insights",
    "design tutorials",
    "React",
    "Next.js",
    "TypeScript",
    "UI/UX design",
    "digital marketing",
    "Nepal tech blog",
    "Griffity Studios blog",
  ],
  authors: [{ name: "Griffity Studios Team" }],
  creator: "Griffity Studios",
  publisher: "Griffity Studios",
  alternates: {
    canonical: "https://www.griffitystudios.com/blogs",
  },
  openGraph: {
    title: "Blog | Tech Insights & Tutorials | Griffity Studios",
    description:
      "Explore expert articles on web development, branding, design, and technology from Griffity Studios.",
    url: "https://www.griffitystudios.com/blogs",
    siteName: "Griffity Studios",
    images: [
      {
        url: "https://www.griffitystudios.com/logos/og-cover.jpg",
        width: 1200,
        height: 630,
        alt: "Griffity Studios Blog - Latest Articles",
        type: "image/jpeg",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Blog | Tech Insights & Tutorials | Griffity Studios",
    description:
      "Expert insights on web development, branding, design, and technology from Griffity Studios.",
    images: ["https://www.griffitystudios.com/logos/og-cover.jpg"],
    creator: "@GriffityStudios",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default async function BlogPage() {
  const articles = await getSortedArticles();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": "https://www.griffitystudios.com/blogs/#blog",
    name: "Griffity Studios Blog - Tech Insights & Tutorials",
    description:
      "A blog featuring the latest insights, tutorials, and best practices in web development, branding, design, and technology from Griffity Studios.",
    url: "https://www.griffitystudios.com/blogs",
    inLanguage: "en-US",
    publisher: {
      "@type": "Organization",
      "@id": "https://www.griffitystudios.com/#organization",
      name: "Griffity Studios",
      logo: {
        "@type": "ImageObject",
        url: "https://www.griffitystudios.com/logos/logo.png",
      },
    },
    blogPost: articles.slice(0, 10).map((article: ArticleItem) => ({
      "@type": "BlogPosting",
      "@id": `https://www.griffitystudios.com/blogs/${article.slug || article.id}#blogpost`,
      headline: article.title,
      description: article.excerpt,
      url: `https://www.griffitystudios.com/blogs/${article.slug || article.id}`,
      datePublished: article.publishedAt,
      author: {
        "@type": "Person",
        name: article.author,
      },
      publisher: {
        "@type": "Organization",
        name: "Griffity Studios",
      },
      keywords: Array.isArray(article.tags)
        ? article.tags.join(", ")
        : "",
      image:
        article.imageUrl ||
        "https://www.griffitystudios.com/logos/logo.png",
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="min-h-screen" style={{ backgroundColor: "#051016" }}>
  <Nav {...navConfig} />

   {/* Hero */}
<header className="relative overflow-hidden pt-44 pb-14 lg:pt-80 lg:pb-16">
  {/* Background image */}
  <div className="absolute inset-0">
    <Image
      src="/images/blogs/blogs-hero.png"
      alt=""
      fill
      priority
      className="object-cover"
    />
  </div>

 

  <div className="relative max-w-7xl mx-auto px-4">
    <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8">
      <div>
        <div className="flex items-center gap-3 mb-4">
          <span className="w-16 h-px bg-primary" />
          <span className="font-poppins text-xl font-semibold tracking-[0.2em] text-primary uppercase">
            [Blogs]
          </span>
        </div>

        <h1 className="font-poppins text-6xl sm:text-7xl lg:text-8xl font-bold leading-[1.05] tracking-tight">
          <span className="text-white">The</span>
          <br />
          <span className="text-primary">Insights</span>
        </h1>
      </div>

      <p className="font-poppins text-sm lg:text-base text-slate-400 max-w-[220px] lg:text-right lg:mb-2">
        Writing About Design, Code, And Everything In Between.
      </p>
    </div>
  </div>
</header>

        {/* Articles */}
        <main className="max-w-7xl mx-auto px-4 pb-24 pt-12">
          <ArticleItemList articles={articles} />
        </main>
      </div>
    </>
  );
}
