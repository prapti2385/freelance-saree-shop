import type { Metadata } from 'next';
import {
  absoluteUrl,
  getPublicProduct,
  getShopInfo,
  jsonLdScript,
  productDescription,
  productJsonLd,
  shopDisplayName,
} from '@/lib/seo';

export const dynamic = 'force-dynamic';

interface ProductLayoutProps {
  children: React.ReactNode;
  params: { id: string };
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const [product, shop] = await Promise.all([getPublicProduct(params.id), getShopInfo()]);
  const shopName = shopDisplayName(shop);

  if (!product) {
    return {
      title: { absolute: 'Saree not available' },
      robots: { index: false, follow: true },
    };
  }

  const title = product.name;
  const description = productDescription(product, shop);
  const image = product.images[0]?.url ? absoluteUrl(product.images[0].url) : null;
  const path = `/catalogue/${product.id}`;

  return {
    title: { absolute: `${title} | ${shopName}` },
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      locale: 'en_IN',
      url: path,
      siteName: shopName,
      title: `${title} | ${shopName}`,
      description,
      ...(image ? { images: [{ url: image, alt: `${product.name} — ${shopName}` }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | ${shopName}`,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export default async function ProductLayout({ children, params }: ProductLayoutProps) {
  const [product, shop] = await Promise.all([getPublicProduct(params.id), getShopInfo()]);
  if (!product) return <>{children}</>;

  const ld = jsonLdScript(productJsonLd(product, shop));

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ld }} />
      {children}
    </>
  );
}
