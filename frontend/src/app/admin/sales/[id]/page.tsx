'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, MessageCircle, Phone, ReceiptIndianRupee, User, Wallet } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import {
  CHANNEL_META,
  formatDateTime,
  formatINR,
  PAYMENT_META,
  phoneDigits,
  whatsappLink,
} from '@/lib/format';
import type { Sale } from '@/lib/types';
import { ErrorState, PageLoader, cn } from '@/components/ui';

export default function SaleDetailsPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [sale, setSale] = useState<Sale | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api<{ sale: Sale }>(`/sales/${id}`);
      setSale(res.sale);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load this sale.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <PageLoader label="Loading sale…" />;

  if (error || !sale) {
    return (
      <div>
        <Link href="/admin/sales" className="btn-ghost btn-sm -ml-2">
          <ArrowLeft size={15} /> Sales
        </Link>
        <div className="mt-4">
          <ErrorState message={error || 'Sale not found.'} onRetry={() => void load()} />
        </div>
      </div>
    );
  }

  const pieces = sale.items.reduce((sum, i) => sum + i.quantity, 0);
  const showCost = sale.items.some((i) => i.purchasePrice !== undefined);

  return (
    <div>
      <Link href="/admin/sales" className="btn-ghost btn-sm -ml-2">
        <ArrowLeft size={15} /> Sales
      </Link>

      {/* Header */}
      <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="section-label">Sale details</span>
            <span className={cn('badge', CHANNEL_META[sale.channel]?.cls)}>{CHANNEL_META[sale.channel]?.label}</span>
          </div>
          <h1 className="page-title mt-2">{sale.saleNumber}</h1>
          <p className="mt-1.5 text-sm text-slate-500">{formatDateTime(sale.createdAt)}</p>
        </div>
        <div className="rounded-2xl bg-brand-700 px-5 py-3.5 text-white shadow-lift sm:text-right">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-200">Total amount</p>
          <p className="mt-0.5 text-2xl font-bold leading-none">{formatINR(sale.totalAmount)}</p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[1fr_340px]">
        {/* Items */}
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-4 sm:px-5">
            <h2 className="text-base font-bold text-ink">Sarees sold</h2>
            <span className="text-xs font-semibold text-slate-500">
              {pieces} piece{pieces === 1 ? '' : 's'} · {sale.items.length} line{sale.items.length === 1 ? '' : 's'}
            </span>
          </div>

          <ul className="divide-y divide-slate-100">
            {sale.items.map((item, index) => {
              const hasCost = item.purchasePrice !== undefined;
              const margin =
                hasCost && item.purchasePrice !== null && item.purchasePrice !== undefined
                  ? Math.round((item.unitPrice - item.purchasePrice) * 100) / 100
                  : null;
              return (
                <li key={item.id} className="px-4 py-4 sm:px-5">
                  <div className="flex items-start gap-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-xs font-bold text-brand-700 ring-1 ring-brand-100">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <Link href={`/admin/inventory/${item.productId}`} className="font-semibold text-ink hover:text-brand-700">
                        {item.productName}
                      </Link>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {item.colour} · SKU {item.sku}
                        {item.fabric ? ` · ${item.fabric}` : ''}
                      </p>

                      <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
                        <span className="text-slate-600">
                          {item.quantity} × <span className="font-semibold text-ink">{formatINR(item.unitPrice)}</span>
                        </span>
                        <span className="font-bold text-brand-800">{formatINR(item.lineTotal)}</span>
                      </div>

                      {hasCost && (
                        <p className="mt-1.5 text-xs text-slate-500">
                          {item.purchasePrice === null ? (
                            <span className="font-medium text-amber-700">
                              Purchase price not recorded — profit not calculated for this item.
                            </span>
                          ) : (
                            <>
                              Purchase {formatINR(item.purchasePrice)} per piece ·{' '}
                              <span className={cn('font-semibold', margin !== null && margin < 0 ? 'text-rose-600' : 'text-emerald-700')}>
                                Margin {formatINR(margin)} per piece
                              </span>
                            </>
                          )}
                        </p>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center justify-between border-t border-slate-100 bg-brand-50/60 px-4 py-3.5 sm:px-5">
            <span className="text-sm font-semibold text-brand-800">Total</span>
            <span className="text-lg font-bold text-brand-900">{formatINR(sale.totalAmount)}</span>
          </div>
        </section>

        {/* Side */}
        <div className="space-y-5">
          {/* Customer */}
          <section className="card p-4 sm:p-5">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                <User size={17} />
              </span>
              <h2 className="text-[15px] font-bold text-ink">Customer</h2>
            </div>
            <dl className="mt-3.5 space-y-2.5 text-sm">
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Name</dt>
                <dd className="mt-0.5 font-medium text-ink">{sale.customerName || 'Walk-in customer'}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Phone</dt>
                <dd className="mt-0.5 font-medium text-ink">{sale.customerPhone || 'Not recorded'}</dd>
              </div>
            </dl>
            {sale.customerPhone && phoneDigits(sale.customerPhone).length >= 6 && (
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <a href={`tel:${sale.customerPhone.replace(/\s/g, '')}`} className="btn-secondary btn-sm">
                  <Phone size={14} /> Call
                </a>
                <a
                  href={whatsappLink(
                    sale.customerPhone,
                    `Namaste${sale.customerName ? ` ${sale.customerName}` : ''}! Thank you for shopping with us.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-whatsapp btn-sm"
                >
                  <MessageCircle size={14} /> WhatsApp
                </a>
              </div>
            )}
          </section>

          {/* Payments */}
          <section className="card p-4 sm:p-5">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                <Wallet size={17} />
              </span>
              <h2 className="text-[15px] font-bold text-ink">Payment breakdown</h2>
            </div>
            <ul className="mt-3.5 space-y-2">
              {sale.payments.map((p, i) => (
                <li key={p.id ?? i} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3.5 py-2.5">
                  <span className={cn('badge', PAYMENT_META[p.method].cls)}>{PAYMENT_META[p.method].label}</span>
                  <span className="text-sm font-bold text-ink">{formatINR(p.amount)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-sm">
              <span className="font-semibold text-slate-600">Total paid</span>
              <span className="font-bold text-brand-800">{formatINR(sale.payments.reduce((s, p) => s + p.amount, 0))}</span>
            </div>
          </section>

          {(sale.notes || sale.createdBy) && (
            <section className="card p-4 sm:p-5">
              <h2 className="text-[15px] font-bold text-ink">More information</h2>
              {sale.notes && (
                <div className="mt-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Notes</p>
                  <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-600">{sale.notes}</p>
                </div>
              )}
              {sale.createdBy && (
                <div className="mt-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Recorded by</p>
                  <p className="mt-1 text-sm font-medium text-ink">{sale.createdBy}</p>
                </div>
              )}
            </section>
          )}

          {showCost && (
            <p className="flex items-start gap-2 px-1 text-xs leading-relaxed text-slate-500">
              <ReceiptIndianRupee size={14} className="mt-0.5 shrink-0" />
              Purchase prices and margins are visible to owners and inventory managers only.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
