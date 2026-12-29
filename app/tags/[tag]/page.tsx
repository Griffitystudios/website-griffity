import { Metadata } from "next";
import { notFound } from "next/navigation";
import ArticleList from "@/components/insights/list";
import Footer from "@/components/site/footer";
import { SiteFestival, SiteHeader } from "@/components/festivals/site";
import { getArticles, showDate } from "@/lib/content";

const normalize = (value: string) => value.toLowerCase().replace(/\s+/g, " ").trim();

export async function generateMetadata({ params }: { params: Promise<{ tag: string }> }): Promise<Metadata> {
   const { tag } = await params;
  const tagParam = decodeURIComponent(tag);
  const articles = await getArticles();
  const taggedArticles = articles.filter((article) =>
    article.tags?.some((tag) => normalize(tag) === normalize(tagParam))
  );
  
  const articleCount = taggedArticles.length;
  const title = `${tagParam} - ${articleCount} Articles | Griffity Studios`;
  const description = `Discover ${articleCount} in-depth articles about ${tagParam}. Expert insights and resources from Griffity Studios to help you master this topic.`;
  const canonical = `https://www.griffitystudios.com/tags/${encodeURIComponent(tagParam)}`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "Griffity Studios",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function TagPage({ params }: { params: Promise<{ tag: string }> }) {
  const { tag } = await params;
  const tagParam = decodeURIComponent(tag);
  const articles = await getArticles();

  const taggedArticles = articles.filter((article) =>
    article.tags?.some((tag) => normalize(tag) === normalize(tagParam))
  );

  if (taggedArticles.length === 0) {
    return notFound();
  }

  return (
    <div className="menu-grid">
      <SiteHeader />
      <SiteFestival>
      <main>
        <div className="wrap pb-9 pt-[112px] md:pb-14 md:pt-[160px]">
          <p className="eyebrow">[TOPIC]</p>
          <h1 className="title mt-2">{tagParam}</h1>
          <p className="mt-4 text-[16px] text-soft md:text-[19px]">{taggedArticles.length} {taggedArticles.length === 1 ? "article" : "articles"}</p>
        </div>
        <ArticleList rows={taggedArticles.map((a) => ({ slug: a.slug, title: a.title, topic: a.topic, date: showDate(a.publishedAt), covers: a.covers, drawn: a.drawn }))} />
      </main>
      </SiteFestival>
      <Footer />
    </div>
  );
}
