'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Menu, Phone, ShoppingBag, X } from 'lucide-react';
import { BrandMark } from '@/components/brand';
import { useCart } from '@/components/providers';
import { whatsappLink } from '@/lib/format';
import type { Shop } from '@/lib/types';

interface ShopHeaderProps {
  shop: Shop | null;
}

const LINKS = [
  { href: '/', label: 'Home' },
  { href: '/catalogue', label: 'Collection' },
  { href: '/contact', label: 'Visit us' },
];

export function ShopHeader({ shop }: ShopHeaderProps) {
  const pathname = usePathname();
  const { count, ready } = useCart();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-50 border-b border-brand-200/70 bg-white">
      <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <BrandMark />

        <nav className="hidden items-center gap-8 md:flex" aria-label="Main">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`relative py-1.5 text-sm font-semibold transition-colors ${
                isActive(link.href)
                  ? 'text-brand-800 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:bg-gold'
                  : 'text-slate-500 hover:text-brand-800'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <Link
            href="/enquiry"
            className="relative inline-flex min-h-[44px] items-center gap-2 px-2 text-sm font-semibold text-brand-800 transition-colors hover:text-brand-600 sm:px-3"
            aria-label="Enquiry cart"
          >
            <ShoppingBag size={17} strokeWidth={1.8} />
            <span className="hidden sm:inline">Enquiry cart</span>
            {ready && count > 0 && (
              <span className="grid h-5 min-w-[20px] place-items-center rounded-sm bg-brand-700 px-1 text-[11px] font-bold text-white">
                {count}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="grid h-11 w-11 place-items-center text-brand-800 transition-colors hover:text-brand-500 md:hidden"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
          >
            {open ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="animate-slide-up border-t border-brand-200/70 bg-white px-4 pb-4 pt-2 md:hidden">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className={`flex min-h-[48px] items-center border-b border-brand-100 px-1 font-display text-lg ${
                isActive(link.href) ? 'text-brand-800' : 'text-slate-600'
              }`}
            >
              {link.label}
            </Link>
          ))}
          <div className="mt-4 flex gap-2">
            {shop?.contactPhone && (
              <a href={`tel:${shop.contactPhone.replace(/\s/g, '')}`} className="btn-secondary flex-1">
                <Phone size={16} /> Call shop
              </a>
            )}
            {shop?.whatsappNumber && (
              <a
                href={whatsappLink(shop.whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-whatsapp flex-1"
              >
                WhatsApp
              </a>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
