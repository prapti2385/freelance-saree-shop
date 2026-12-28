import type { Metadata, Viewport } from 'next';
import { Fraunces, Karla } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/providers';
import { getSiteUrl } from '@/lib/seo';

// Fraunces gives headings a hand-set, bookish feel. Karla stays quiet and readable for body text.
const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-fraunces', display: 'swap' });
const karla = Karla({ subsets: ['latin'], variable: '--font-karla', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: 'SareeFlow — Sarees & Shop Management',
    template: '%s | SareeFlow',
  },
  description:
    'SareeFlow is the customer catalogue and shop management app for a saree boutique. Browse the collection, enquire on WhatsApp, and manage stock and sales.',
  applicationName: 'SareeFlow',
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
    : undefined,
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#294A68',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${karla.variable}`}>
      <body className="min-h-screen bg-brand-50 font-sans text-ink">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
