import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/book'],
        disallow: ['/dashboard', '/dashboard/', '/login', '/api/'],
      },
    ],
    sitemap: 'https://strikzclub.techwing.cloud/sitemap.xml',
  };
}
