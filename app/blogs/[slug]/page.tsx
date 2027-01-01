import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import Share from "@/components/insights/share";
import Cover from "@/components/site/cover";
import Amber from "@/components/site/amber";
import Footer from "@/components/site/footer";
import { SiteFestival, SiteHeader } from "@/components/festivals/site";
import { prepare } from "@/lib/article-html";
import { getArticle, getArticles, isoDate, movedTo, showDate } from "@/lib/content";
import { jsonLdHtml } from "@/lib/json-ld";

interface PageProps {
  params: Promise<{ slug: string }>;
}

interface MetadataProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: MetadataProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticle(slug);

  if (!article) {
    return {
      title: "Article Not Found | Griffity Studios",
      description: "Sorry, the requested article could not be found.",
    };
  }

  const metaDescription = article.description || article.excerpt;

  return {
    // Google cuts longer titles, so the name only comes behind when it fits
    title: article.title.length <= 42 ? `${article.title} | Griffity Studios` : article.title,
    description: metaDescription.substring(0, 155),
    keywords: `${article.tags.join(", ")}${article.category ? `, ${article.category}` : ""}, ${article.title}, Griffity Studios`,
    authors: [{ name: article.author }],
    creator: article.author,
    publisher: "Griffity Studios",
    category: article.category || "Technology",
    classification: "Blog",
    alternates: {
      canonical: `https://www.griffitystudios.com/blogs/${article.slug}`,
    },
    openGraph: {
      title: article.title,
      description: metaDescription.substring(0, 155),
      url: `https://www.griffitystudios.com/blogs/${article.slug}`,
      siteName: "Griffity Studios",
      images: [
        {
          url: article.imageUrl || "/logos/og-cover.jpg",
          width: article.covers?.share.width ?? 1200,
          height: article.covers?.share.height ?? 630,
          alt: article.title,
        },
      ],
      locale: "en_US",
      type: "article",
      publishedTime: isoDate(article.publishedAt),
      modifiedTime: isoDate(article.publishedAt),
      authors: [article.author],
      tags: article.tags,
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description: metaDescription.substring(0, 155),
      images: [article.imageUrl || "/logos/og-cover.jpg"],
      creator: `@GriffityStudios`,
    },
    robots: {
      index: true,
      follow: true,
      nocache: false,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
  };
}

const ArticlePage = async ({ params }: PageProps) => {
  const { slug } = await params;
  const article = await getArticle(slug);
  const all = await getArticles();

  if (!article) {
    const now = movedTo("articles", slug);
    if (now) permanentRedirect(`/blogs/${now}`);
    notFound();
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `https://www.griffitystudios.com/blogs/${article.slug}`,
    headline: article.title,
    alternativeHeadline: article.excerpt,
    description: article.description || article.excerpt,
    image: {
      "@type": "ImageObject",
      url: new URL(article.imageUrl || "/logos/og-cover.jpg", "https://www.griffitystudios.com").href,
      height: 630,
      width: 1200,
    },
    url: `https://www.griffitystudios.com/blogs/${article.slug}`,
    datePublished: isoDate(article.publishedAt),
    dateModified: isoDate(article.publishedAt),
    inLanguage: "en-US",
    author: {
      "@type": "Person",
      name: article.author,
      url: "https://www.griffitystudios.com",
    },
    publisher: {
      "@type": "Organization",
      name: "Griffity Studios",
      logo: {
        "@type": "ImageObject",
        url: "https://www.griffitystudios.com/logos/logo.png",
        height: 512,
        width: 512,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `https://www.griffitystudios.com/blogs/${article.slug}`,
    },
    keywords: article.tags.join(", "),
    articleSection: article.category || "Technology",
    wordCount: article.content.replace(/<[^>]+>/g, "").split(" ").length,
    articleBody: article.description || article.excerpt,
  };

  const currentUrl = `https://www.griffitystudios.com/blogs/${article.slug}`;

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: "https://www.griffitystudios.com",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Blogs",
        item: "https://www.griffitystudios.com/blogs",
      },
      {
        "@type": "ListItem",
        position: 3,
        name: article.title,
        item: currentUrl,
      },
    ],
  };

  const at = all.findIndex((a) => a.slug === article.slug);
  const older = all[at + 1];
  const newer = all[at - 1];
  const cover = article.covers?.share;
  const ratio = cover ? cover.width / cover.height : 1.6;
  const { html, headings } = prepare(article.content, article.title);

  return (
    <div className="menu-grid">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdHtml(jsonLd)}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdHtml(breadcrumbJsonLd)}
      />

      <SiteHeader />
      <SiteFestival calm>
      <main>
        <header className="wrap grid gap-7 pt-[112px] md:grid-cols-[1fr_44%] md:items-end md:gap-10 md:pt-[150px] xl:grid-cols-[1fr_540px] xl:gap-16 xl:pt-[180px]">
          {/* Covers often have words on them, so each keeps its own shape instead of being cropped. */}
          <div className="relative overflow-hidden rounded-[16px] md:order-2 md:rounded-[22px]" style={{ aspectRatio: ratio }}><Cover article={article} shape="share" sizes="(min-width: 768px) 44vw, 100vw" priority className="h-full w-full" /></div>
          <div>
            <p className="eyebrow">[{article.topic.toUpperCase()}]</p>
            <h1 className={`mt-3 font-bold tracking-[-0.03em] md:mt-6 ${article.title.length > 58 ? "text-[33px] leading-[1.06] md:text-[38px] xl:text-[56px]" : "text-[43px] leading-[1.02] md:text-[54px] xl:text-[80px]"}`}>{article.title}</h1>
            <p className="mt-4 text-[16px] leading-[1.55] md:mt-7 xl:text-[19px]">By {article.author}<br />Published <time dateTime={isoDate(article.publishedAt)}>{showDate(article.publishedAt)}</time>&nbsp; ·&nbsp; {article.readTime} min read</p>
          </div>
        </header>
        <div className="wrap grid gap-9 pt-12 md:grid-cols-[160px_1fr] md:gap-9 md:pt-20 xl:grid-cols-[260px_1fr] xl:gap-20 xl:pt-[120px]">
          <aside className="order-2 md:order-none">
            <div className="md:sticky md:top-[120px]">
              {headings.length > 1 && (
                <nav aria-label="On this page" className="hidden md:block">
                  <p className="text-[14px] font-semibold text-label">ON THIS PAGE</p>
                  <ul className="no-scrollbar mt-3 max-h-[50vh] space-y-2.5 overflow-y-auto text-[14px] leading-[1.4] text-soft xl:text-[16px]">
                    {headings.map((h) => <li key={h.id}><a href={`#${h.id}`} className="hover:text-ink">{h.text}</a></li>)}
                  </ul>
                </nav>
              )}
              <Share url={currentUrl} title={article.title} />
            </div>
          </aside>
          <div className="min-w-0 max-w-[860px]">
            <div className="article" dangerouslySetInnerHTML={{ __html: html }} />
            {article.tags.length > 0 && (
              <ul className="mt-12 flex flex-wrap gap-2.5" aria-label="Topics">
                {article.tags.map((tag) => <li key={tag}><Link href={`/tags/${encodeURIComponent(tag)}`} className="block rounded-full border border-line px-4 py-2 text-[14px] hover:border-gold md:text-[15px]">{tag}</Link></li>)}
              </ul>
            )}
            <aside aria-label="Talk to us" className="mt-12 md:mt-16">
              <Amber pose="sits" className="mx-auto [--h:190px] md:hidden" />
              <div className="relative rounded-[22px] border border-line bg-card px-[22px] py-7 max-md:-mt-1 md:min-h-[266px] md:py-9 md:pl-10 md:pr-[230px]">
                <h2 className="text-[26px] font-bold leading-[1.15] tracking-[-0.02em] md:text-[34px] md:leading-[1.12]">Want this for your business?</h2>
                <p className="mt-2 text-[16px] leading-[1.55] text-soft md:mt-2.5 md:text-[18px]">Tell Amber about it. The first consultation is free.</p>
                <Link href="/#consultation" className="btn-gold mt-5 w-full md:mt-6 md:w-auto">TALK TO US</Link>
                <Amber pose="sits" alt="Amber, the dog of the team" className="absolute bottom-0 right-5 hidden md:block md:[--h:236px] xl:[--h:256px]" />
              </div>
            </aside>
          </div>
        </div>
        <nav aria-label="More articles" className="mt-14 border-y border-line md:mt-24 xl:mt-[130px]">
          <div className="md:wrap grid md:grid-cols-2">
            {[["PREVIOUS ARTICLE", older], ["NEXT ARTICLE", newer]].map(([label, a], i) =>
              typeof a === "object" ? (
                <Link key={i} href={`/blogs/${a.slug}`} className={`group block px-6 py-7 md:py-11 xl:py-16 ${i && older ? "border-t border-line md:border-l md:border-t-0 md:pl-9 md:pr-0 xl:pl-16" : "md:pl-0 md:pr-9 xl:pr-16"}`}>
                  <p className="text-[13px] font-semibold text-label md:text-[16px]">{label as string}</p>
                  <p className="mt-2 text-[24px] font-bold leading-[1.12] tracking-[-0.03em] group-hover:text-gold md:text-[28px] xl:text-[40px]">{a.title}</p>
                </Link>
              ) : null
            )}
          </div>
        </nav>
        <div className="wrap flex flex-col justify-center gap-3.5 pb-14 pt-8 md:flex-row md:pb-[100px] md:pt-[60px]">
          <Link href="/blogs" className="btn-gold">EXPLORE INSIGHTS</Link>
          <Link href="/" className="btn-line">BACK TO HOME</Link>
        </div>
      </main>
      </SiteFestival>
      <Footer />
    </div>
  );
};

export default ArticlePage;
