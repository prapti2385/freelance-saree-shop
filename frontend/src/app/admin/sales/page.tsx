'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Plus, ReceiptIndianRupee, Search, X } from 'lucide-react';
import { api, qs } from '@/lib/api';
import { CHANNEL_META, formatDateTime, formatINR, PAYMENT_META } from '@/lib/format';
import { useDebounced } from '@/lib/hooks';
import type { Paged, Sale } from '@/lib/types';
import {
  EmptyState,
  ErrorState,
  Pagination,
  Skeleton,
  cn,
} from '@/components/ui';

const PERIODS = [
  { value: '', label: 'All time' },
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'last7', label: 'Last 7 days' },
  { value: 'thisMonth', label: 'This month' },
  { value: 'lastMonth', label: 'Last month' },
  { value: 'custom', label: 'Custom dates' },
];

type SalesResponse = Paged<Sale> & { totalAmount: number };

export default function SalesHistoryPage() {
  const [search, setSearch] = useState('');
  const [preset, setPreset] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [channel, setChannel] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [page, setPage] = useState(1);

  const [data, setData] = useState<SalesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const debouncedSearch = useDebounced(search, 350);

  const load = useCallback(
    (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      const datePart = preset === 'custom' ? { from: from || undefined, to: to || undefined } : { preset: preset || undefined };
      return api<SalesResponse>(
        `/sales${qs({
          search: debouncedSearch || undefined,
          ...datePart,
          channel: channel || undefined,
          paymentMethod: paymentMethod || undefined,
          page,
          limit: 12,
        })}`,
        { signal },
      )
        .then((res) => {
          if (!signal?.aborted) setData(res);
        })
        .catch((err: Error) => {
          if (err.name !== 'AbortError') setError(err.message || 'Could not load sales.');
        })
        .finally(() => {
          if (!signal?.aborted) setLoading(false);
        });
    },
    [debouncedSearch, preset, from, to, channel, paymentMethod, page],
  );

  useEffect(() => {
    const ctrl = new AbortController();
    void load(ctrl.signal);
    return () => ctrl.abort();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, preset, from, to, channel, paymentMethod]);

  const hasFilters = Boolean(search || preset || channel || paymentMethod);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">Sales</h1>
          <p className="mt-1.5 text-sm text-slate-500">
            {data ? `${data.total} sale${data.total === 1 ? '' : 's'} · ${formatINR(data.totalAmount)}` : 'Your sales history'}
          </p>
        </div>
        <Link href="/admin/sales/new" className="btn-primary">
          <Plus size={18} /> Record sale
        </Link>
      </div>

      {/* Filters */}
      <div className="mt-5 space-y-3">
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search sale number, customer, phone or SKU…"
            className="input pl-10 pr-10"
            aria-label="Search sales"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-slate-400 hover:bg-slate-100"
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <select value={preset} onChange={(e) => setPreset(e.target.value)} className="input" aria-label="Date range">
            {PERIODS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
          <select value={channel} onChange={(e) => setChannel(e.target.value)} className="input" aria-label="Sales channel">
            <option value="">All channels</option>
            <option value="STORE">In store</option>
            <option value="WHATSAPP">WhatsApp</option>
          </select>
          <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="input" aria-label="Payment method">
            <option value="">All payment methods</option>
            <option value="CASH">Cash</option>
            <option value="UPI">UPI</option>
            <option value="CARD">Card</option>
            <option value="OTHER">Other</option>
          </select>
        </div>

        {preset === 'custom' && (
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="sales-from" className="label">
                From
              </label>
              <input id="sales-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="input" />
            </div>
            <div>
              <label htmlFor="sales-to" className="label">
                To
              </label>
              <input id="sales-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="input" />
            </div>
          </div>
        )}
      </div>

      {/* List */}
      <div className="mt-5">
        {error ? (
          <ErrorState message={error} onRetry={() => void load()} />
        ) : loading && !data ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-[128px] rounded-2xl" />
            ))}
          </div>
        ) : data && data.items.length > 0 ? (
          <>
            <div className={cn('space-y-3', loading && 'opacity-60 transition-opacity')}>
              {data.items.map((sale) => {
                const pieces = sale.items.reduce((sum, i) => sum + i.quantity, 0);
                return (
                  <Link
                    key={sale.id}
                    href={`/admin/sales/${sale.id}`}
                    className="card block p-4 transition hover:border-brand-200 hover:shadow-lift"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold text-ink">{sale.saleNumber}</p>
                          <span className={cn('badge', CHANNEL_META[sale.channel]?.cls)}>{CHANNEL_META[sale.channel]?.label}</span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {formatDateTime(sale.createdAt)} · {sale.customerName || 'Walk-in customer'}
                          {sale.customerPhone ? ` · ${sale.customerPhone}` : ''}
                        </p>
                      </div>
                      <p className="shrink-0 text-base font-bold text-brand-800">{formatINR(sale.totalAmount)}</p>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span className="font-medium">
                        {pieces} piece{pieces === 1 ? '' : 's'} · {sale.items.length} line{sale.items.length === 1 ? '' : 's'}
                      </span>
                      <span className="truncate">
                        {sale.items[0]?.productName}
                        {sale.items.length > 1 ? ` +${sale.items.length - 1} more` : ''}
                      </span>
                    </div>

                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {sale.payments.map((p, i) => (
                        <span key={p.id ?? i} className={cn('badge', PAYMENT_META[p.method].cls)}>
                          {PAYMENT_META[p.method].label} {formatINR(p.amount)}
                        </span>
                      ))}
                    </div>
                  </Link>
                );
              })}
            </div>
            <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
          </>
        ) : (
          <div className="card">
            <EmptyState
              icon={ReceiptIndianRupee}
              title={hasFilters ? 'No sales match these filters' : 'No sales recorded yet'}
              description={
                hasFilters
                  ? 'Try a different date range, customer or sale number.'
                  : 'Record your first sale. It will appear here with full payment and item details.'
              }
              action={
                hasFilters ? (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      setSearch('');
                      setPreset('');
                      setFrom('');
                      setTo('');
                      setChannel('');
                      setPaymentMethod('');
                    }}
                  >
                    Clear filters
                  </button>
                ) : (
                  <Link href="/admin/sales/new" className="btn-primary">
                    <Plus size={17} /> Record your first sale
                  </Link>
                )
              }
            />
          </div>
        )}
      </div>
    </div>
  );
}
