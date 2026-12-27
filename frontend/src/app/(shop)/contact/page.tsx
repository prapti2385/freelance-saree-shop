'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { api } from '@/lib/api';
import { whatsappLink } from '@/lib/format';
import type { Paged, PublicProduct, Shop } from '@/lib/types';
import { Skeleton } from '@/components/ui';

export default function ContactPage() {
  const [shop, setShop] = useState<Shop | null>(null);
  const [bannerImage, setBannerImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      api<{ shop: Shop }>('/public/shop'),
      api<Paged<PublicProduct>>('/public/products?limit=4').catch(() => null),
    ])
      .then(([shopRes, productsRes]) => {
        if (!active) return;
        setShop(shopRes.shop);
        setBannerImage(productsRes?.items.find((p) => p.images[0]?.url)?.images[0]?.url ?? null);
      })
      .catch(() => undefined)
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const shopName = shop?.shopName || 'SareeFlow';
  const waNumber = shop?.whatsappNumber || '';
  const phone = shop?.contactPhone || '';

  return (
    <div className="bg-white">
      <section className="border-b border-brand-100 bg-gradient-to-b from-brand-50 to-white">
        <div className="mx-auto max-w-7xl px-4 pb-12 pt-12 text-center sm:px-6 lg:px-8 lg:pb-16 lg:pt-16">
          <p className="section-label">We would love to help</p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">Visit our shop</h1>
          <p className="mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-slate-600">
            Come in to see the full collection, or reach us on WhatsApp or phone. We reply personally during shop
            hours.
          </p>
        </div>
      </section>

      <div className="mx-auto grid grid-cols-1 max-w-6xl gap-6 px-4 py-12 sm:px-6 lg:grid-cols-3 lg:px-8 lg:py-16">
        {/* Contact cards */}
        <div className="space-y-4 lg:col-span-1">
          <div className="card p-5">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
              <MapPin size={20} />
            </span>
            <h2 className="mt-4 text-base font-bold text-ink">{shopName}</h2>
            {loading ? (
              <>
                <Skeleton className="mt-2 h-4 w-full" />
                <Skeleton className="mt-2 h-4 w-2/3" />
              </>
            ) : (
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{shop?.address || 'Our full address will be updated soon.'}</p>
            )}
            {shop?.address && (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shop.address)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary btn-sm mt-4"
              >
                Open in Google Maps
              </a>
            )}
          </div>

          <div className="card p-5">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
              <MessageCircle size={20} />
            </span>
            <h2 className="mt-4 text-base font-bold text-ink">WhatsApp enquiry</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              {waNumber ? `Message us on WhatsApp at ${waNumber}. Share a saree name or send your enquiry cart.` : 'WhatsApp number will be updated soon.'}
            </p>
            {waNumber && (
              <a
                href={whatsappLink(waNumber, `Namaste ${shopName}! I would like to enquire about your sarees.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-whatsapp btn-sm mt-4"
              >
                <MessageCircle size={15} /> Start a chat
              </a>
            )}
          </div>

          <div className="card p-5">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
              <Phone size={20} />
            </span>
            <h2 className="mt-4 text-base font-bold text-ink">Call us</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              {phone ? `Talk to us at ${phone}.` : 'Phone number will be updated soon.'}
            </p>
            {phone && (
              <a href={`tel:${phone.replace(/\s/g, '')}`} className="btn-secondary btn-sm mt-4">
                <Phone size={15} /> Call {phone}
              </a>
            )}
            {shop?.email && (
              <a href={`mailto:${shop.email}`} className="mt-4 flex items-center gap-2 text-sm font-medium text-brand-700 hover:underline">
                <Mail size={15} /> {shop.email}
              </a>
            )}
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-6 lg:col-span-2">
          <div className="relative overflow-hidden rounded-[2rem] shadow-soft ring-1 ring-brand-100">
            {bannerImage ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={bannerImage} alt={`Saree from ${shopName}`} className="aspect-[4/3] w-full object-cover sm:aspect-[16/9]" />
                <div className="absolute inset-0 bg-gradient-to-t from-brand-950/70 via-brand-950/10 to-transparent" />
              </>
            ) : (
              <div className="aspect-[4/3] w-full bg-gradient-to-br from-brand-800 via-brand-700 to-brand-500 sm:aspect-[16/9]" />
            )}
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
              <p className="section-label !text-brand-200">Plan your visit</p>
              <h2 className="mt-2 font-display text-2xl font-semibold text-white sm:text-3xl">See, touch and drape your favourites</h2>
            </div>
          </div>

          <div className="card p-6 sm:p-7">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                <Clock size={19} />
              </span>
              <div>
                <h2 className="text-base font-bold text-ink">Before you visit or enquire</h2>
                <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-600">
                  <li>· Our online catalogue shows sarees from our shop stock. Availability changes daily.</li>
                  <li>· Add sarees to the enquiry cart and send the list on WhatsApp. We confirm availability first.</li>
                  <li>· Enquiries do not reserve stock. A saree is sold only when we confirm the sale and record it.</li>
                  <li>· For visits, call or message us and we will keep your selected sarees ready for you.</li>
                </ul>
              </div>
            </div>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link href="/catalogue" className="btn-primary">
                Browse the collection <ArrowRight size={16} />
              </Link>
              {waNumber && (
                <a
                  href={whatsappLink(waNumber, `Namaste ${shopName}! I would like to know more about your sarees.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-whatsapp"
                >
                  <MessageCircle size={17} /> WhatsApp us
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
