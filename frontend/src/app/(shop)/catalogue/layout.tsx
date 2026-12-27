import type { Metadata } from 'next';
import { clampText, getShareImage, getShopInfo, shopDisplayName } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const [shop, image] = await Promise.all([getShopInfo(), getShareImage()]);
  const shopName = shopDisplayName(shop);
  const title = 'Saree Collection';
  const description = clampText(
    `Browse the saree collection at ${shopName}. See real photos, colours and prices. Add sarees to your enquiry cart and message us on WhatsApp.`,
    160,
  );
  return {
    title: { absolute: `${title} | ${shopName}` },
    description,
    alternates: { canonical: '/catalogue' },
    openGraph: {
      type: 'website',
      locale: 'en_IN',
      url: '/catalogue',
      siteName: shopName,
      title: `${title} | ${shopName}`,
      description,
      ...(image ? { images: [{ url: image, alt: `${shopName} saree collection` }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | ${shopName}`,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export default function CatalogueLayout({ children }: { children: React.ReactNode }) {
  return children;
}
