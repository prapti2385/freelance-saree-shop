'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, ChevronLeft, ChevronRight, MessageCircle, Phone, ShoppingBag, X } from 'lucide-react';
import { formatINR, whatsappLink } from '@/lib/format';
import type { PublicProduct, Shop } from '@/lib/types';
import { useCart, useToast } from '@/components/providers';
import { ShopProductCard, priceRange } from '@/components/shop/product-card';
import { ProductImage, cn } from '@/components/ui';

export function ProductDetailView({
  product,
  shop,
  related,
}: {
  product: PublicProduct;
  shop: Shop | null;
  related: PublicProduct[];
}) {
  const { items, add, ready } = useCart();
  const toast = useToast();

  const firstAvailable = product.variants.find((v) => v.inStock) ?? product.variants[0];
  const [mainImage, setMainImage] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState<string>(firstAvailable?.id ?? '');

  const images = useMemo(() => product?.images ?? [], [product]);
  const selectedVariant = useMemo(
    () => product?.variants.find((v) => v.id === selectedVariantId) ?? product?.variants[0] ?? null,
    [product, selectedVariantId],
  );
  const cartItem = useMemo(
    () => items.find((i) => i.variantId === selectedVariant?.id) ?? null,
    [items, selectedVariant],
  );

  const stepImage = useCallback(
    (dir: number) => {
      if (images.length < 2) return;
      setMainImage((prev) => (prev + dir + images.length) % images.length);
    },
    [images.length],
  );

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(false);
      if (e.key === 'ArrowRight') stepImage(1);
      if (e.key === 'ArrowLeft') stepImage(-1);
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [lightbox, stepImage]);

  const cover = images[mainImage]?.url ?? product.images[0]?.url ?? null;
  const shopName = shop?.shopName || 'SareeFlow';

  const specs = [
    ['Fabric', product.fabric],
    ['Colour', selectedVariant?.colour ?? '—'],
    ['Design', product.design],
    ['Category', product.category],
  ].filter(([, value]) => Boolean(value));

  const enquiryMessage = selectedVariant
    ? `Namaste ${shopName}! I am interested in this saree:\n\n${product.name} (${selectedVariant.colour})\nSKU: ${selectedVariant.sku}\nPrice: ${formatINR(selectedVariant.sellingPrice)}\n\nIs it available?`
    : `Namaste ${shopName}! I am interested in ${product.name}. Is it available?`;

  const handleAdd = () => {
    if (!selectedVariant) return;
    if (!selectedVariant.inStock) {
      toast.info('This colour is sold out. Please choose another colour.');
      return;
    }
    add({
      productId: product.id,
      variantId: selectedVariant.id,
      name: product.name,
      colour: selectedVariant.colour,
      sku: selectedVariant.sku,
      price: selectedVariant.sellingPrice,
      image: cover,
    });
    toast.success(cartItem ? 'Quantity updated in your enquiry cart.' : 'Added to your enquiry cart.');
  };

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8 lg:pt-8">
        <nav className="flex items-center gap-1.5 text-xs font-medium text-slate-500" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-brand-700">
            Home
          </Link>
          <ChevronRight size={13} />
          <Link href="/catalogue" className="hover:text-brand-700">
            Collection
          </Link>
          <ChevronRight size={13} />
          <span className="truncate text-slate-700">{product.name}</span>
        </nav>

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
          {/* Gallery */}
          <div>
            <div className="relative overflow-hidden border border-brand-200 bg-brand-50">
              <button
                type="button"
                onClick={() => cover && setLightbox(true)}
                className="block w-full cursor-zoom-in"
                aria-label="Open larger image"
              >
                <ProductImage src={cover} alt={`${product.name} — ${selectedVariant?.colour ?? ''}`} className="aspect-[4/5] w-full" />
              </button>
              {product.featured && <span className="badge absolute left-0 top-4 bg-white px-3 py-1.5 text-brand-800 shadow-sm">Featured</span>}
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => stepImage(-1)}
                    className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center border border-brand-200 bg-white text-brand-800 transition hover:border-brand-600"
                    aria-label="Previous image"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepImage(1)}
                    className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center border border-brand-200 bg-white text-brand-800 transition hover:border-brand-600"
                    aria-label="Next image"
                  >
                    <ChevronRight size={20} />
                  </button>
                  <span className="absolute bottom-4 right-4 bg-brand-950/75 px-2.5 py-1 text-[11px] font-semibold text-white">
                    {mainImage + 1} / {images.length}
                  </span>
                </>
              )}
            </div>

            {images.length > 1 && (
              <div className="no-scrollbar mt-4 flex gap-3 overflow-x-auto pb-1">
                {images.map((img, index) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setMainImage(index)}
                    className={cn(
                      'h-24 w-[76px] shrink-0 overflow-hidden border border-brand-200 bg-brand-50 ring-2 ring-offset-2 transition sm:h-28 sm:w-[90px]',
                      index === mainImage ? 'ring-brand-600' : 'ring-transparent hover:ring-brand-200',
                    )}
                    aria-label={`View image ${index + 1}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.url} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div className="lg:pt-2">
            {product.category && <p className="section-label">{product.category}</p>}
            <h1 className="mt-2 font-display text-3xl font-normal leading-[1.1] tracking-tight text-ink sm:text-[40px]">
              {product.name}
            </h1>
            {(product.design || product.fabric) && (
              <p className="mt-2 text-sm text-slate-500">{[product.design, product.fabric].filter(Boolean).join(' · ')}</p>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <p className="font-display text-4xl font-medium text-ink">{formatINR(selectedVariant?.sellingPrice ?? product.minPrice)}</p>
              {product.maxPrice > product.minPrice && (
                <span className="text-sm text-slate-500">Range: {priceRange(product)}</span>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {selectedVariant ? (
                selectedVariant.inStock ? (
                  <span className="badge bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    {selectedVariant.stockStatus === 'LOW_STOCK' ? 'Limited pieces available' : 'Available'}
                  </span>
                ) : (
                  <span className="badge bg-rose-50 text-rose-700 border border-rose-200">Sold out in this colour</span>
                )
              ) : null}
              <span className="badge bg-slate-100 text-slate-600 border border-slate-200">SKU: {selectedVariant?.sku ?? '—'}</span>
            </div>

            {/* Colour selector */}
            {product.variants.length > 1 && (
              <div className="mt-7">
                <p className="label">
                  Colour: <span className="font-normal text-slate-500">{selectedVariant?.colour}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      className={cn(
                        'chip min-h-[42px] px-4',
                        v.id === selectedVariant?.id ? 'chip-active' : 'chip-idle',
                        !v.inStock && v.id !== selectedVariant?.id && 'opacity-60',
                      )}
                    >
                      {v.colour}
                      {!v.inStock && <span className="text-[10px] font-semibold uppercase">· sold out</span>}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {product.description && (
              <div className="mt-7">
                <h2 className="border-t border-brand-200 pt-5 font-display text-xl font-normal text-ink">About this saree</h2>
                <p className="mt-2 whitespace-pre-line text-[15px] leading-[1.8] text-slate-600">{product.description}</p>
              </div>
            )}

            {/* Spec table */}
            <dl className="mt-7 grid grid-cols-2 gap-px overflow-hidden border border-brand-200 bg-brand-200 text-sm">
              {specs.map(([label, value], index) => (
                <div
                  key={label}
                  className={cn(
                    'bg-white px-4 py-3',
                    specs.length % 2 === 1 && index === specs.length - 1 && 'col-span-2',
                  )}
                >
                  <dt className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-500">{label}</dt>
                  <dd className="mt-0.5 font-medium text-ink">{value}</dd>
                </div>
              ))}
            </dl>

            {/* Actions */}
            <div className="mt-7 space-y-3">
              <button
                type="button"
                onClick={handleAdd}
                disabled={!selectedVariant || !selectedVariant.inStock}
                className="btn-primary btn-lg w-full"
              >
                {cartItem ? <Check size={19} /> : <ShoppingBag size={19} />}
                {cartItem ? `In enquiry cart (${cartItem.quantity}) — add another` : 'Add to enquiry cart'}
              </button>
              <div className="grid grid-cols-2 gap-3">
                {shop?.whatsappNumber ? (
                  <a href={whatsappLink(shop.whatsappNumber, enquiryMessage)} target="_blank" rel="noopener noreferrer" className="btn-whatsapp">
                    <MessageCircle size={17} /> WhatsApp
                  </a>
                ) : (
                  <Link href="/contact" className="btn-whatsapp">
                    <MessageCircle size={17} /> Contact
                  </Link>
                )}
                {shop?.contactPhone ? (
                  <a href={`tel:${shop.contactPhone.replace(/\s/g, '')}`} className="btn-secondary">
                    <Phone size={17} /> Call shop
                  </a>
                ) : (
                  <Link href="/contact" className="btn-secondary">
                    <Phone size={17} /> Call shop
                  </Link>
                )}
              </div>
              {ready && cartItem && (
                <Link href="/enquiry" className="btn-ghost w-full">
                  View enquiry cart ({items.reduce((s, i) => s + i.quantity, 0)})
                </Link>
              )}
            </div>

            <div className="mt-6 border border-brand-200 bg-brand-50 px-4 py-3.5 text-[13px] leading-relaxed text-brand-800">
              <strong className="font-semibold">How enquiries work:</strong> adding a saree to your cart does not reserve
              it. Send us your list on WhatsApp. We confirm availability and price personally before any sale.
            </div>
          </div>
        </div>

        {/* Related */}
        {related.length > 0 && (
          <section className="mt-16 border-t border-brand-200 pt-10 lg:mt-24">
            <div className="flex items-end justify-between gap-4">
              <div className="min-w-0">
                <p className="section-label">You may also like</p>
                <h2 className="mt-2 break-words font-display text-2xl font-normal text-ink sm:text-3xl">
                  {product.category ? `More from ${product.category}` : 'More sarees you may like'}
                </h2>
              </div>
              <Link
                href={product.category ? `/catalogue?category=${encodeURIComponent(product.category)}` : '/catalogue'}
                className="btn-ghost btn-sm shrink-0"
              >
                View all
              </Link>
            </div>
            <div className="mt-7 grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-7">
              {related.map((p) => (
                <ShopProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}

        <div className="mt-12">
          <Link href="/catalogue" className="btn-ghost btn-sm">
            <ArrowLeft size={15} /> Back to collection
          </Link>
        </div>
      </div>

      {/* Lightbox */}
      {lightbox && cover && (
        <div className="fixed inset-0 z-[95] flex flex-col bg-brand-950/95 animate-fade-in" role="dialog" aria-modal="true" aria-label="Image viewer">
          <div className="flex items-center justify-between px-4 py-4 text-white sm:px-6">
            <span className="min-w-0 flex-1 truncate pr-3 text-sm font-medium">
              {product.name}
              {images.length > 1 ? ` · ${mainImage + 1} / ${images.length}` : ''}
            </span>
            <button
              type="button"
              onClick={() => setLightbox(false)}
              className="grid h-11 w-11 shrink-0 place-items-center border border-white/20 bg-white/10 text-white transition hover:bg-white/20"
              aria-label="Close image viewer"
            >
              <X size={20} />
            </button>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center px-3 pb-6 sm:px-8">
            {images.length > 1 && (
              <button
                type="button"
                onClick={() => stepImage(-1)}
                className="absolute left-3 z-10 grid h-12 w-12 place-items-center border border-white/20 bg-white/10 text-white transition hover:bg-white/20 sm:left-8"
                aria-label="Previous image"
              >
                <ChevronLeft size={24} />
              </button>
            )}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cover} alt={product.name} className="max-h-full max-w-full object-contain" />
            {images.length > 1 && (
              <button
                type="button"
                onClick={() => stepImage(1)}
                className="absolute right-3 z-10 grid h-12 w-12 place-items-center border border-white/20 bg-white/10 text-white transition hover:bg-white/20 sm:right-8"
                aria-label="Next image"
              >
                <ChevronRight size={24} />
              </button>
            )}
          </div>
          {images.length > 1 && (
            <div className="flex justify-center gap-2 px-4 pb-6">
              {images.map((img, index) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setMainImage(index)}
                  className={cn(
                    'h-1.5 w-8 rounded-full transition',
                    index === mainImage ? 'bg-white' : 'bg-white/30 hover:bg-white/50',
                  )}
                  aria-label={`Show image ${index + 1}`}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
