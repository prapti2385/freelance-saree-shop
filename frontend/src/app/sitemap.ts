import type { MetadataRoute } from 'next';
import { getAllPublicProducts, getSiteUrl } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();
  const now = new Date();
  const products = await getAllPublicProducts();

  const entries: MetadataRoute.Sitemap = [
    {
      url: `${base}/`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${base}/catalogue`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${base}/contact`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
  ];

  for (const product of products) {
    const modified = product.createdAt ? new Date(product.createdAt) : now;
    entries.push({
      url: `${base}/catalogue/${product.id}`,
      lastModified: Number.isNaN(modified.getTime()) ? now : modified,
      changeFrequency: 'weekly',
      priority: 0.8,
      ...(product.images[0]?.url
        ? { images: [product.images[0].url.startsWith('http') ? product.images[0].url : `${base}${product.images[0].url}`] }
        : {}),
    });
  }

  return entries;
}
