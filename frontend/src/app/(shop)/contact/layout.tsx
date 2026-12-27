import type { Metadata } from 'next';
import {
  clampText,
  getShareImage,
  getShopInfo,
  shopDisplayName,
  shopDescription,
} from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const [shop, image] = await Promise.all([getShopInfo(), getShareImage()]);
  const shopName = shopDisplayName(shop);
  const title = 'Visit Our Shop & Contact';
  const contactLine = [
    `${shopName} — visit our shop or contact us for sarees.`,
    shop?.address?.trim() ? `Our shop address: ${shop.address.trim()}.` : '',
    shop?.contactPhone?.trim() ? `Call ${shop.contactPhone.trim()}.` : '',
    shop?.whatsappNumber?.trim() ? 'Message us on WhatsApp for price and availability.' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const description = clampText(contactLine || shopDescription(shop), 160);

  return {
    title: { absolute: `${title} | ${shopName}` },
    description,
    alternates: { canonical: '/contact' },
    openGraph: {
      type: 'website',
      locale: 'en_IN',
      url: '/contact',
      siteName: shopName,
      title: `${title} | ${shopName}`,
      description,
      ...(image ? { images: [{ url: image, alt: `${shopName} sarees` }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | ${shopName}`,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
