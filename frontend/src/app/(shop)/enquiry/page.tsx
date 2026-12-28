'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, MessageCircle, Minus, Phone, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { formatINR, whatsappLink } from '@/lib/format';
import type { Shop } from '@/lib/types';
import { useCart, useToast } from '@/components/providers';
import { ConfirmDialog, EmptyState, PageLoader, ProductImage } from '@/components/ui';

export default function EnquiryPage() {
  const { items, ready, setQty, remove, clear, count, total } = useCart();
  const toast = useToast();
  const [shop, setShop] = useState<Shop | null>(null);
  const [name, setName] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    let active = true;
    api<{ shop: Shop }>('/public/shop')
      .then((d) => active && setShop(d.shop))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const shopName = shop?.shopName || 'SareeFlow';
  const waNumber = shop?.whatsappNumber || '';

  const message = useMemo(() => {
    const lines = items.map(
      (item, i) =>
        `${i + 1}. ${item.name} (${item.colour})\n   SKU: ${item.sku}\n   Qty: ${item.quantity} × ${formatINR(item.price)} = ${formatINR(item.price * item.quantity)}`,
    );
    return [
      `Namaste ${shopName}!`,
      '',
      'I would like to enquire about these sarees:',
      '',
      ...lines,
      '',
      `Total (indicative): ${formatINR(total)}`,
      name.trim() ? `My name: ${name.trim()}` : '',
      '',
      'Please confirm availability. Thank you!',
    ]
      .filter((l) => l !== '')
      .join('\n');
  }, [items, shopName, total, name]);

  if (!ready) return <PageLoader label="Loading your enquiry cart…" />;

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          icon={ShoppingBag}
          titleTag="h1"
          title="Your enquiry cart is empty"
          description="Browse the collection and add sarees you like. Then send us the list on WhatsApp and we will confirm availability."
          action={
            <Link href="/catalogue" className="btn-primary btn-lg">
              Browse the collection <ArrowRight size={17} />
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <p className="section-label">Your selection</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <h1 className="font-display text-3xl font-normal tracking-tight text-ink sm:text-4xl">Enquiry cart</h1>
          <button type="button" onClick={() => setConfirmClear(true)} className="btn-ghost btn-sm text-rose-600 hover:bg-rose-50">
            <Trash2 size={14} /> Clear cart
          </button>
        </div>
        <p className="mt-3 max-w-2xl text-[15.5px] leading-[1.8] text-slate-600">
          {count} piece{count === 1 ? '' : 's'} selected. Send this list to us on WhatsApp. We will confirm availability
          and the final amount.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px]">
          {/* Items */}
          <div className="space-y-4">
            {items.map((item) => (
              <div key={item.variantId} className="flex gap-4 border border-brand-200 bg-white p-3 sm:p-4">
                <Link href={`/catalogue/${item.productId}`} className="shrink-0">
                  <ProductImage src={item.image} alt={item.name} className="h-[104px] w-20 sm:h-[128px] sm:w-24" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link href={`/catalogue/${item.productId}`} className="line-clamp-2 font-display text-[19px] font-normal leading-snug text-ink underline-offset-4 hover:underline">
                        {item.name}
                      </Link>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {item.colour} · SKU {item.sku}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => remove(item.variantId)}
                      className="grid h-9 w-9 shrink-0 place-items-center text-slate-400 transition hover:text-rose-600"
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
                    <div className="inline-flex items-center border border-brand-200 bg-white">
                      <button
                        type="button"
                        onClick={() => setQty(item.variantId, item.quantity - 1)}
                        disabled={item.quantity <= 1}
                        className="grid h-10 w-10 place-items-center text-brand-800 disabled:opacity-40"
                        aria-label="Decrease quantity"
                      >
                        <Minus size={15} />
                      </button>
                      <span className="w-8 text-center text-sm font-bold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => setQty(item.variantId, item.quantity + 1)}
                        disabled={item.quantity >= 10}
                        className="grid h-10 w-10 place-items-center text-brand-800 disabled:opacity-40"
                        aria-label="Increase quantity"
                      >
                        <Plus size={15} />
                      </button>
                    </div>
                    <div className="text-right">
                      <p className="text-[15px] font-semibold text-ink">{formatINR(item.price * item.quantity)}</p>
                      <p className="text-[11px] text-slate-400">{formatINR(item.price)} each</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            <Link href="/catalogue" className="btn-ghost btn-sm">
              <Plus size={15} /> Add more sarees
            </Link>
          </div>

          {/* Summary */}
          <div className="lg:sticky lg:top-24 lg:self-start">
            <div className="border border-brand-200 bg-white p-5 sm:p-6">
              <h2 className="border-b border-brand-200 pb-3 font-display text-xl font-normal text-ink">Enquiry summary</h2>

              <div className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Pieces</span>
                  <span className="font-semibold text-ink">{count}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Indicative total</span>
                  <span className="font-semibold text-ink">{formatINR(total)}</span>
                </div>
              </div>

              <div className="mt-4">
                <label htmlFor="enquiry-name" className="label">
                  Your name <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  id="enquiry-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Priya Sharma"
                  className="input"
                  maxLength={60}
                />
              </div>

              {waNumber ? (
                <a
                  href={whatsappLink(waNumber, message)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-whatsapp btn-lg mt-5 w-full"
                  onClick={() => toast.info('Stock is not reserved yet. We confirm it with you on WhatsApp.')}
                >
                  <MessageCircle size={19} /> Enquire to order on WhatsApp
                </a>
              ) : (
                <div className="mt-5 border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-900">
                  The shop WhatsApp number is not set yet. Please call us to enquire.
                </div>
              )}

              {shop?.contactPhone && (
                <a href={`tel:${shop.contactPhone.replace(/\s/g, '')}`} className="btn-secondary mt-2.5 w-full">
                  <Phone size={17} /> Call {shop.contactPhone}
                </a>
              )}

              <div className="mt-4 border border-brand-200 bg-brand-50 px-3.5 py-3 text-xs leading-relaxed text-brand-800">
                Adding sarees to the cart or sending a WhatsApp message does <strong>not</strong> reserve stock. We
                confirm availability with you first. Only a confirmed sale reduces our stock.
              </div>

              <details className="mt-4">
                <summary className="cursor-pointer text-xs font-semibold text-brand-700">Preview the message</summary>
                <pre className="mt-2 whitespace-pre-wrap border border-brand-100 bg-brand-50 p-3 font-sans text-xs leading-relaxed text-slate-600">
                  {message}
                </pre>
              </details>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmClear}
        title="Clear enquiry cart?"
        message="This removes all sarees from your enquiry cart."
        confirmLabel="Clear cart"
        danger
        onClose={() => setConfirmClear(false)}
        onConfirm={() => {
          clear();
          setConfirmClear(false);
          toast.success('Enquiry cart cleared.');
        }}
      />
    </div>
  );
}
