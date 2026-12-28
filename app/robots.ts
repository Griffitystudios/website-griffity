import type { MetadataRoute } from 'next'
 
export default function robots(): MetadataRoute.Robots {
  // The test site must stay out of Google
  if (process.env.NEXT_PUBLIC_SITE_ENV === 'test') return { rules: { userAgent: '*', disallow: '/' } }

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/office', '/portal', '/share/', '/_next/'],
        crawlDelay: 1,
      },
      {
        userAgent: 'Googlebot',
        allow: '/',
      },
      {
        userAgent: 'Bingbot',
        allow: '/',
      },
      {
        userAgent: 'Slurp',
        allow: '/',
      },
    ],
    sitemap: 'https://www.griffitystudios.com/sitemap.xml',
  }
}
