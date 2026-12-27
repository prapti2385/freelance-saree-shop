'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Home, LayoutGrid, MessageCircle, Phone, ShoppingBag } from 'lucide-react';
import { useCart } from '@/components/providers';
import { api } from '@/lib/api';
import { whatsappLink } from '@/lib/format';
import type { Shop } from '@/lib/types';

/** Simple bottom shortcuts for phones: Home, Sarees, Enquiry cart and WhatsApp/Call. */
export function MobileActionBar() {
  const pathname = usePathname();
  const { count, ready } = useCart();
  const [shop, setShop] = useState<Shop | null>(null);

  useEffect(() => {
    let active = true;
    api<{ shop: Shop }>('/public/shop')
      .then((d) => active && setShop(d.shop))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));
  const cell =
    'relative flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-semibold transition-colors';

  return (
    <nav
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-brand-100 bg-white/95 backdrop-blur-xl md:hidden"
      aria-label="Quick links"
    >
      <div className="grid h-[60px] grid-cols-4">
        <Link href="/" className={`${cell} ${isActive('/') ? 'text-brand-800' : 'text-slate-500'}`} aria-current={isActive('/') ? 'page' : undefined}>
          <Home size={20} strokeWidth={1.9} />
          Home
        </Link>
        <Link
          href="/catalogue"
          className={`${cell} ${isActive('/catalogue') ? 'text-brand-800' : 'text-slate-500'}`}
          aria-current={isActive('/catalogue') ? 'page' : undefined}
        >
          <LayoutGrid size={20} strokeWidth={1.9} />
          Sarees
        </Link>
        <Link
          href="/enquiry"
          className={`${cell} ${isActive('/enquiry') ? 'text-brand-800' : 'text-slate-500'}`}
          aria-current={isActive('/enquiry') ? 'page' : undefined}
        >
          <span className="relative">
            <ShoppingBag size={20} strokeWidth={1.9} />
            {ready && count > 0 && (
              <span className="absolute -right-2.5 -top-1.5 grid h-4 min-w-[16px] place-items-center rounded-full bg-brand-700 px-1 text-[9px] font-bold leading-none text-white">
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
            className={`${cell} text-emerald-700`}
          >
            <MessageCircle size={20} strokeWidth={1.9} />
            WhatsApp
          </a>
        ) : shop?.contactPhone ? (
          <a href={`tel:${shop.contactPhone.replace(/\s/g, '')}`} className={`${cell} text-brand-700`}>
            <Phone size={20} strokeWidth={1.9} />
            Call shop
          </a>
        ) : (
          <Link href="/contact" className={`${cell} ${isActive('/contact') ? 'text-brand-800' : 'text-slate-500'}`}>
            <Phone size={20} strokeWidth={1.9} />
            Visit us
          </Link>
        )}
      </div>
    </nav>
  );
}
