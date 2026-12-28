import Link from 'next/link';
import { MapPin, Phone, Mail, Share2 } from 'lucide-react';
import { BrandMark } from '@/components/brand';
import { whatsappLink } from '@/lib/format';
import { getSiteUrl } from '@/lib/seo';
import type { Shop } from '@/lib/types';

export function ShopFooter({ shop }: { shop: Shop | null }) {
  const name = shop?.shopName || 'SareeFlow';
  const shareUrl = `${getSiteUrl()}/`;
  const shareText = `${name} — saree collection`;
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(`${shareText}. Browse real photos and prices, and enquire on WhatsApp.`);

  return (
    <footer className="relative mt-auto overflow-hidden bg-brand-900 text-brand-100">
      <div aria-hidden className="weave-light pointer-events-none absolute inset-0 opacity-60" />
      <div className="relative mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-14 sm:px-6 md:grid-cols-3 lg:px-8">
        <div>
          <BrandMark light />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-brand-200/90">
            {shop?.tagline && <span>{shop.tagline}. </span>}
            Browse our collection online, then message us on WhatsApp to confirm availability.
          </p>
          {shop?.whatsappNumber && (
            <a
              href={whatsappLink(shop.whatsappNumber, `Namaste ${name}! I have a question about your sarees.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-whatsapp mt-5"
            >
              Chat on WhatsApp
            </a>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-brand-300">
            <span className="inline-flex items-center gap-1.5">
              <Share2 size={14} /> Share this shop:
            </span>
            <a
              href={`https://wa.me/?text=${encodedText}%20${encodedUrl}`}
              target="_blank"
              rel="noopener noreferrer"
              className="underline-offset-2 transition hover:text-white hover:underline"
            >
              WhatsApp
            </a>
            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
              target="_blank"
              rel="noopener noreferrer"
              className="underline-offset-2 transition hover:text-white hover:underline"
            >
              Facebook
            </a>
            <a
              href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="underline-offset-2 transition hover:text-white hover:underline"
            >
              X (Twitter)
            </a>
          </div>
        </div>

        <div>
          <h3 className="border-b border-white/15 pb-2 font-display text-lg font-normal text-white">Explore</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href="/" className="transition hover:text-white">
                Home
              </Link>
            </li>
            <li>
              <Link href="/catalogue" className="transition hover:text-white">
                Saree collection
              </Link>
            </li>
            <li>
              <Link href="/enquiry" className="transition hover:text-white">
                Enquiry cart
              </Link>
            </li>
            <li>
              <Link href="/contact" className="transition hover:text-white">
                Contact & directions
              </Link>
            </li>
            <li>
              <Link href="/login" className="text-brand-300 transition hover:text-white">
                Shop owner login
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="border-b border-white/15 pb-2 font-display text-lg font-normal text-white">Visit our shop</h3>
          <ul className="mt-4 space-y-3 text-sm">
            <li className="flex items-start gap-2.5">
              <MapPin size={16} className="mt-0.5 shrink-0 text-brand-300" />
              <span className="leading-relaxed">{shop?.address || 'Shop address will be updated soon.'}</span>
            </li>
            {shop?.contactPhone && (
              <li className="flex items-center gap-2.5">
                <Phone size={16} className="shrink-0 text-brand-300" />
                <a href={`tel:${shop.contactPhone.replace(/\s/g, '')}`} className="hover:text-white">
                  {shop.contactPhone}
                </a>
              </li>
            )}
            {shop?.email && (
              <li className="flex items-center gap-2.5">
                <Mail size={16} className="shrink-0 text-brand-300" />
                <a href={`mailto:${shop.email}`} className="hover:text-white">
                  {shop.email}
                </a>
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="relative border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 pb-[calc(6rem_+_env(safe-area-inset-bottom))] pt-5 text-xs text-brand-300 sm:flex-row sm:px-6 md:pb-5 lg:px-8">
          <p>© {new Date().getFullYear()} {name}. All rights reserved.</p>
          <p>Enquiries are confirmed personally on WhatsApp or by phone. No online payment is collected.</p>
        </div>
      </div>
    </footer>
  );
}
