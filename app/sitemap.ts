import { MetadataRoute } from 'next';
import { getArticles, getJobs, getProducts, getProjects, isoDate } from '@/lib/content';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://www.griffitystudios.com';
  
  // Get all articles for blog URLs
  const [articles, projects, jobs, products] = await Promise.all([getArticles(), getProjects(), getJobs(), getProducts()]);
  
  const blogUrls = articles.map((article) => ({
    url: `${baseUrl}/blogs/${article.slug}`,
    lastModified: isoDate(article.publishedAt),
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));

  // Only real dates: Google stops believing dates that change by themselves
  const newest = articles.map((a) => isoDate(a.publishedAt)).sort().at(-1);

  return [
    {
      url: baseUrl,
      changeFrequency: 'weekly',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/blogs`,
      ...(newest && { lastModified: newest }),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/careers`,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/ecommerce`,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    { url: `${baseUrl}/portfolio`, changeFrequency: 'weekly', priority: 0.9 },
    ...projects.map((p) => ({ url: `${baseUrl}/portfolio/${p.slug}`, changeFrequency: 'monthly' as const, priority: 0.7 })),
    ...(products.length ? [{ url: `${baseUrl}/products`, changeFrequency: 'weekly' as const, priority: 0.9 }] : []),
    ...products.map((p) => ({ url: `${baseUrl}/products/${p.slug}`, changeFrequency: 'monthly' as const, priority: 0.8 })),
    ...jobs.map((j) => ({ url: `${baseUrl}/careers/apply/${j.id}`, changeFrequency: 'weekly' as const, priority: 0.5 })),
    ...['terms-of-service', 'privacy-policy', 'cookie-policy'].map((s) => ({ url: `${baseUrl}/${s}`, changeFrequency: 'yearly' as const, priority: 0.2 })),
    ...blogUrls,
  ];
}
