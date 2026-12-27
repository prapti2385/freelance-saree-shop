import type { Metadata } from 'next';
import { ShopHeader } from '@/components/shop/shop-header';
import { ShopFooter } from '@/components/shop/shop-footer';
import { MobileActionBar } from '@/components/shop/mobile-action-bar';
import {
  getShareImage,
  getShopInfo,
  jsonLdScript,
  shopDescription,
  shopDisplayName,
  storeJsonLd,
} from '@/lib/seo';

// Public pages read the shop details and sarees at request time, so changes in
// the shop manager appear in titles, descriptions and structured data at once.
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const [shop, image] = await Promise.all([getShopInfo(), getShareImage()]);
  const shopName = shopDisplayName(shop);
  const tagline = shop?.tagline?.trim();
  const title = `${shopName} — ${tagline || 'Saree Collection'}`;
  const description = shopDescription(shop);

  return {
    title: { absolute: title },
    description,
    applicationName: shopName,
    keywords: [
      'saree',
      'sarees',
      'saree shop',
      'saree collection',
      'silk saree',
      'cotton saree',
      'banarasi saree',
      shopName,
    ],
    alternates: { canonical: '/' },
    openGraph: {
      type: 'website',
      locale: 'en_IN',
      url: '/',
      siteName: shopName,
      title,
      description,
      ...(image ? { images: [{ url: image, alt: `Saree from ${shopName}` }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      ...(image ? { images: [image] } : {}),
    },
    robots: { index: true, follow: true },
  };
}

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const shop = await getShopInfo();
  const image = await getShareImage();

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(storeJsonLd(shop, image)) }}
      />
      <ShopHeader />
      <main className="flex-1">{children}</main>
      <ShopFooter />
      <MobileActionBar />
    </div>
  );
}
