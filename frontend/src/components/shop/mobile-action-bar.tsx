'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, LayoutGrid, MessageCircle, Phone, ShoppingBag } from 'lucide-react';
import { useCart } from '@/components/providers';
import { whatsappLink } from '@/lib/format';
import type { Shop } from '@/lib/types';

/** Simple bottom shortcuts for phones: Home, Sarees, Enquiry cart and WhatsApp/Call. */
export function MobileActionBar({ shop }: { shop: Shop | null }) {
  const pathname = usePathname();
  const { count, ready } = useCart();

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));
  const cell =
    'relative flex flex-col items-center justify-center gap-1 text-[10.5px] font-semibold transition-colors';

  return (
    <nav
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-brand-200 bg-white md:hidden"
      aria-label="Quick links"
    >
      <div className="grid h-[60px] grid-cols-4">
        <Link
          href="/"
          className={`${cell} ${isActive('/') ? 'text-brand-800 before:absolute before:inset-x-0 before:top-0 before:h-[2px] before:bg-gold' : 'text-slate-500'}`}
          aria-current={isActive('/') ? 'page' : undefined}
        >
          <Home size={20} strokeWidth={1.7} />
          Home
        </Link>
        <Link
          href="/catalogue"
          className={`${cell} ${isActive('/catalogue') ? 'text-brand-800 before:absolute before:inset-x-0 before:top-0 before:h-[2px] before:bg-gold' : 'text-slate-500'}`}
          aria-current={isActive('/catalogue') ? 'page' : undefined}
        >
          <LayoutGrid size={20} strokeWidth={1.7} />
          Sarees
        </Link>
        <Link
          href="/enquiry"
          className={`${cell} ${isActive('/enquiry') ? 'text-brand-800 before:absolute before:inset-x-0 before:top-0 before:h-[2px] before:bg-gold' : 'text-slate-500'}`}
          aria-current={isActive('/enquiry') ? 'page' : undefined}
        >
          <span className="relative">
            <ShoppingBag size={20} strokeWidth={1.7} />
            {ready && count > 0 && (
              <span className="absolute -right-2.5 -top-1.5 grid h-4 min-w-[16px] place-items-center rounded-sm bg-brand-700 px-1 text-[9px] font-bold leading-none text-white">
                {count}
              </span>
            )}
          </span>
          Enquiry cart
        </Link>
        {shop?.whatsappNumber ? (
          <a
            href={whatsappLink(shop.whatsappNumber, `Namaste ${shop.shopName || 'SareeFlow'}! I have a question about your sarees.`)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${cell} text-[#178A45]`}
          >
            <MessageCircle size={20} strokeWidth={1.7} />
            WhatsApp
          </a>
        ) : shop?.contactPhone ? (
          <a href={`tel:${shop.contactPhone.replace(/\s/g, '')}`} className={`${cell} text-brand-700`}>
            <Phone size={20} strokeWidth={1.7} />
            Call shop
          </a>
        ) : (
          <Link
            href="/contact"
            className={`${cell} ${isActive('/contact') ? 'text-brand-800 before:absolute before:inset-x-0 before:top-0 before:h-[2px] before:bg-gold' : 'text-slate-500'}`}
          >
            <Phone size={20} strokeWidth={1.7} />
            Visit us
          </Link>
        )}
      </div>
    </nav>
  );
}
