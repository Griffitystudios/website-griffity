import { MetadataRoute } from 'next';
import { jobs } from '@/app/data/jobs-data';
import { projects } from '@/content/projects';
import { getSortedArticles, toDate } from '@/lib/articles';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://www.griffitystudios.com';
  
  // Get all articles for blog URLs
  const articles = getSortedArticles();
  
  const blogUrls = articles.map((article) => ({
    url: `${baseUrl}/blogs/${article.slug}`,
    lastModified: toDate(article.publishedAt) ?? new Date(),
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/blogs`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/careers`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/ecommerce`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    { url: `${baseUrl}/portfolio`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.9 },
    ...projects.map((p) => ({ url: `${baseUrl}/portfolio/${p.slug}`, changeFrequency: 'monthly' as const, priority: 0.7 })),
    ...jobs.map((j) => ({ url: `${baseUrl}/careers/apply/${j.id}`, changeFrequency: 'weekly' as const, priority: 0.5 })),
    ...['terms-of-service', 'privacy-policy', 'cookie-policy'].map((s) => ({ url: `${baseUrl}/${s}`, changeFrequency: 'yearly' as const, priority: 0.2 })),
    ...blogUrls,
  ];
}
