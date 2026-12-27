'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Menu, Phone, ShoppingBag, X } from 'lucide-react';
import { BrandMark } from '@/components/brand';
import { useCart } from '@/components/providers';
import { api } from '@/lib/api';
import { whatsappLink } from '@/lib/format';
import type { Shop } from '@/lib/types';

const LINKS = [
  { href: '/', label: 'Home' },
  { href: '/catalogue', label: 'Collection' },
  { href: '/contact', label: 'Visit us' },
];

export function ShopHeader() {
  const pathname = usePathname();
  const { count, ready } = useCart();
  const [open, setOpen] = useState(false);
  const [shop, setShop] = useState<Shop | null>(null);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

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

  return (
    <header className="sticky top-0 z-50 border-b border-brand-100/70 bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex h-[66px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <BrandMark />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                isActive(link.href) ? 'bg-brand-50 text-brand-800' : 'text-slate-600 hover:bg-brand-50 hover:text-brand-800'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/enquiry"
            className="relative inline-flex min-h-[44px] items-center gap-2 rounded-full border border-brand-200 bg-white px-3.5 text-sm font-semibold text-brand-700 transition hover:bg-brand-50 sm:px-4"
            aria-label="Enquiry cart"
          >
            <ShoppingBag size={17} />
            <span className="hidden sm:inline">Enquiry cart</span>
            {ready && count > 0 && (
              <span className="grid h-5 min-w-[20px] place-items-center rounded-full bg-brand-700 px-1.5 text-[11px] font-bold text-white">
                {count}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="grid h-11 w-11 place-items-center rounded-full text-brand-800 transition hover:bg-brand-50 md:hidden"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="animate-slide-up border-t border-brand-100 bg-white px-4 pb-4 pt-2 md:hidden">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className={`flex min-h-[48px] items-center rounded-xl px-3 text-[15px] font-semibold ${
                isActive(link.href) ? 'bg-brand-50 text-brand-800' : 'text-slate-700'
              }`}
            >
              {link.label}
            </Link>
          ))}
          <div className="mt-2 flex gap-2 border-t border-slate-100 pt-3">
            {shop?.contactPhone && (
              <a href={`tel:${shop.contactPhone.replace(/\s/g, '')}`} className="btn-secondary flex-1">
                <Phone size={16} /> Call shop
              </a>
            )}
            {shop?.whatsappNumber && (
              <a href={whatsappLink(shop.whatsappNumber)} target="_blank" rel="noopener noreferrer" className="btn-whatsapp flex-1">
                WhatsApp
              </a>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
