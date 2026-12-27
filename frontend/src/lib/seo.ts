import { cache } from 'react';
import { formatINR } from './format';
import type { Paged, PublicProduct, Shop } from './types';

export const DEFAULT_SHOP_NAME = 'SareeFlow';

function trimTrailingSlash(value: string): string {
  return value.trim().replace(/\/+$/, '');
}

/** Public address of the website. Set NEXT_PUBLIC_SITE_URL online (for example https://your-shop.vercel.app). */
export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return trimTrailingSlash(explicit);
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return 'http://127.0.0.1:3000';
}

/** Address of the API server used by server-side code (metadata, sitemap). */
export function getApiUrl(): string {
  return trimTrailingSlash(process.env.API_URL || 'http://127.0.0.1:4000');
}

/** Turns a local path or Cloudinary URL into a full https address. */
export function absoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${getSiteUrl()}${path.startsWith('/') ? path : `/${path}`}`;
}

async function serverApiGet<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${getApiUrl()}/api${path}`, {
      // Keep server data for 60 seconds so pages open fast and stay fresh.
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    // If the API is asleep or offline, pages still open with safe default details.
    return null;
  }
}

export const getShopInfo = cache(async (): Promise<Shop | null> => {
  const data = await serverApiGet<{ shop: Shop }>('/public/shop');
  return data?.shop ?? null;
});

export const getPublicProduct = cache(async (id: string): Promise<PublicProduct | null> => {
  const data = await serverApiGet<{ product: PublicProduct }>(`/public/products/${encodeURIComponent(id)}`);
  return data?.product ?? null;
});

/** Public saree list from the API, used by server-rendered pages. */
export const getPublicProducts = cache(async (query: string): Promise<Paged<PublicProduct> | null> => {
  return serverApiGet<Paged<PublicProduct>>(`/public/products${query}`);
});

/** First published saree photo, used as the default sharing image. */
export const getShareImage = cache(async (): Promise<string | null> => {
  const [featured, latest] = await Promise.all([
    serverApiGet<Paged<PublicProduct>>('/public/products?featured=true&limit=1'),
    serverApiGet<Paged<PublicProduct>>('/public/products?limit=1'),
  ]);
  const url = (featured?.items[0] ?? latest?.items[0])?.images[0]?.url;
  return url ? absoluteUrl(url) : null;
});

/** Every published, in-stock saree (used by the sitemap). */
export async function getAllPublicProducts(): Promise<PublicProduct[]> {
  const all: PublicProduct[] = [];
  for (let page = 1; page <= 20; page += 1) {
    const data = await serverApiGet<Paged<PublicProduct>>(`/public/products?limit=100&page=${page}&sort=newest`);
    if (!data?.items?.length) break;
    all.push(...data.items);
    if (page >= (data.totalPages || 1)) break;
  }
  return all;
}

export function shopDisplayName(shop: Shop | null | undefined): string {
  return shop?.shopName?.trim() || DEFAULT_SHOP_NAME;
}

export function clampText(text: string | null | undefined, max = 155): string {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

export function shopDescription(shop: Shop | null): string {
  const name = shopDisplayName(shop);
  const tagline = shop?.tagline?.trim();
  const address = shop?.address?.trim();
  const intro = tagline
    ? `${name} — ${tagline}. Browse timeless sarees, see real photos and prices, and enquire easily on WhatsApp.`
    : `${name} brings you timeless sarees, woven for every moment. Browse real photos and prices and message us on WhatsApp.`;
  return clampText(address ? `${intro} Visit us at ${address}.` : intro, 160);
}

export function storeJsonLd(shop: Shop | null, image: string | null) {
  const name = shopDisplayName(shop);
  return {
    '@context': 'https://schema.org',
    '@type': 'Store',
    name,
    url: absoluteUrl('/'),
    description: shopDescription(shop),
    ...(image ? { image: [image] } : {}),
    ...(shop?.contactPhone ? { telephone: shop.contactPhone } : {}),
    ...(shop?.email ? { email: shop.email } : {}),
    ...(shop?.address
      ? {
          address: {
            '@type': 'PostalAddress',
            streetAddress: shop.address,
            addressCountry: 'IN',
          },
        }
      : {}),
    priceRange: '₹₹',
  };
}

export function productDescription(product: PublicProduct, shop: Shop | null): string {
  if (product.description?.trim()) return clampText(product.description, 300);
  const name = shopDisplayName(shop);
  const colours = product.variants.map((v) => v.colour).filter(Boolean).slice(0, 4);
  const parts = [
    `${product.name}${product.fabric ? ` in ${product.fabric}` : ''} from ${name}.`,
    colours.length > 0 ? `Available in ${colours.join(', ')}.` : '',
    product.minPrice > 0 ? `Price from ${formatINR(product.minPrice)}.` : '',
    'Enquire on WhatsApp.',
  ];
  return clampText(parts.filter(Boolean).join(' '), 160);
}

export function productJsonLd(product: PublicProduct, shop: Shop | null) {
  const name = shopDisplayName(shop);
  const url = absoluteUrl(`/catalogue/${product.id}`);
  const images = product.images.map((img) => absoluteUrl(img.url));
  const inStockCount = product.variants.filter((v) => v.inStock).length;
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    ...(product.description?.trim() ? { description: clampText(product.description, 1000) } : {}),
    ...(images.length > 0 ? { image: images } : {}),
    ...(product.variants[0]?.sku ? { sku: product.variants[0].sku } : {}),
    ...(product.category?.trim() ? { category: product.category } : {}),
    ...(product.fabric?.trim() ? { material: product.fabric } : {}),
    brand: { '@type': 'Brand', name },
    url,
    offers: {
      '@type': 'AggregateOffer',
      url,
      priceCurrency: 'INR',
      lowPrice: product.minPrice,
      highPrice: product.maxPrice,
      offerCount: Math.max(1, inStockCount),
      availability: product.available ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      seller: { '@type': 'Store', name },
    },
  };
}

/** Safe JSON for a <script type="application/ld+json"> tag. */
export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
