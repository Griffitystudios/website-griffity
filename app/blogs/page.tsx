import type { Metadata } from "next";
import Link from "next/link";
import ArticleList from "@/components/insights/list";
import Cover from "@/components/site/cover";
import Footer from "@/components/site/footer";
import { SiteFestival, SiteHeader } from "@/components/festivals/site";
import { ArrowUpRight } from "@/components/site/icons";
import { topics } from "@/lib/cms/schema";
import { getArticles, getInsightsPage, isoDate, showDate } from "@/lib/content";
import { jsonLdHtml } from "@/lib/json-ld";
import type { ArticleItem } from "@/types";

const base: Metadata = {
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

export async function generateMetadata(): Promise<Metadata> {
  const { title, description } = (await getInsightsPage()).seo;
  return { ...base, title, description };
}

export default async function BlogPage() {
  const [articles, { title, intro }] = await Promise.all([getArticles(), getInsightsPage()]);
  const [lead, ...rest] = articles;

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
      datePublished: isoDate(article.publishedAt),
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
      image: new URL(article.imageUrl || "/logos/og-cover.jpg", "https://www.griffitystudios.com").href,
    })),
  };

  return (
    <div className="menu-grid">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdHtml(jsonLd)}
      />

      <SiteHeader />
      <SiteFestival>
      <main>
        <div className="wrap pb-9 pt-[100px] md:pb-14 md:pt-[124px] xl:pb-[76px] xl:pt-[148px]">
          <div className="flex justify-between"><p className="eyebrow">[BLOGS]</p><p className="hidden text-[16px] text-soft md:block xl:text-[19px]">{intro}</p></div>
          <h1 className="whitespace-nowrap text-[clamp(40px,15.2vw,223px)] font-bold leading-[1.06] tracking-[-0.045em] xl:-ml-2">{title.white} <span className="text-gold">{title.gold}</span></h1>
          <p className="mt-1 text-[16px] leading-[1.5] text-soft md:hidden">{intro}</p>
        </div>
        {lead && (
          <Link href={`/blogs/${lead.slug}`} className="group block border-y border-line">
            <article className="md:wrap md:grid md:min-h-[380px] md:grid-cols-2 xl:min-h-[500px] xl:grid-cols-[56%_44%]">
              <Cover article={lead} sizes="(min-width: 768px) 56vw, 100vw" priority className="aspect-[16/9] border-0 md:aspect-auto" />
              <div className="flex flex-col justify-between gap-7 p-6 pb-8 md:py-9 md:pl-9 md:pr-0 xl:py-14 xl:pl-14">
                <div><p className="text-[14px] font-semibold text-label md:text-[18px]">{lead.topic.toUpperCase()}</p><h2 className="mt-2 text-[32px] font-bold leading-[1.05] tracking-[-0.03em] transition-colors group-hover:text-gold md:mt-4 md:text-[36px] xl:text-[52px]">{lead.title}</h2></div>
                <div className="flex items-end justify-between text-[16px] leading-[1.5] xl:text-[20px]">
                  <p>By {lead.author}<br />{showDate(lead.publishedAt)}<br />{lead.readTime} min read</p>
                  <span className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-gold text-navy md:h-[60px] md:w-[60px] xl:h-[84px] xl:w-[84px]"><ArrowUpRight className="h-[44%] w-[44%]" /></span>
                </div>
              </div>
            </article>
          </Link>
        )}
        <ArticleList topics={topics.filter((t) => rest.some((a) => a.topic === t))} rows={rest.map((a) => ({ slug: a.slug, title: a.title, topic: a.topic, date: showDate(a.publishedAt), covers: a.covers, drawn: a.drawn }))} />
      </main>
      </SiteFestival>
      <Footer />
    </div>
  );
}
