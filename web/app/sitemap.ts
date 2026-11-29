import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: 'https://strikzclub.techwing.cloud/',
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: 'https://strikzclub.techwing.cloud/book',
      changeFrequency: 'hourly',
      priority: 0.9,
    },
  ];
}
