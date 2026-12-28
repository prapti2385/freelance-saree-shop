'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { ArrowLeft, History, Search, X } from 'lucide-react';
import { api, qs } from '@/lib/api';
import { formatDateTime, MOVEMENT_META } from '@/lib/format';
import { useDebounced } from '@/lib/hooks';
import type { Movement, MovementType, Paged } from '@/lib/types';
import {
  EmptyState,
  ErrorState,
  PageLoader,
  Pagination,
  ProductImage,
  Skeleton,
  cn,
} from '@/components/ui';

const TYPES: { value: string; label: string }[] = [
  { value: '', label: 'All movements' },
  { value: 'OPENING', label: 'Opening stock' },
  { value: 'ADDITION', label: 'Stock added' },
  { value: 'REMOVAL', label: 'Stock removed' },
  { value: 'SALE', label: 'Sales' },
  { value: 'ADJUSTMENT', label: 'Adjustments' },
];

const PERIODS: { value: string; label: string }[] = [
  { value: '', label: 'All time' },
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'last7', label: 'Last 7 days' },
  { value: 'thisMonth', label: 'This month' },
  { value: 'lastMonth', label: 'Last month' },
  { value: 'custom', label: 'Custom dates' },
];

function HistoryInner() {
  const searchParams = useSearchParams();
  const productId = searchParams.get('productId') ?? '';

  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [preset, setPreset] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);

  const [data, setData] = useState<Paged<Movement> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const debouncedSearch = useDebounced(search, 350);

  const load = useCallback(
    (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      const datePart =
        preset === 'custom'
          ? { from: from || undefined, to: to || undefined }
          : { preset: preset || undefined };
      return api<Paged<Movement>>(
        `/stock/movements${qs({
          search: debouncedSearch || undefined,
          type: type || undefined,
          productId: productId || undefined,
          ...datePart,
          page,
          limit: 20,
        })}`,
        { signal },
      )
        .then((res) => {
          if (!signal?.aborted) setData(res);
        })
        .catch((err: Error) => {
          if (err.name !== 'AbortError') setError(err.message || 'Could not load stock history.');
        })
        .finally(() => {
          if (!signal?.aborted) setLoading(false);
        });
    },
    [debouncedSearch, type, preset, from, to, productId, page],
  );

  useEffect(() => {
    const ctrl = new AbortController();
    void load(ctrl.signal);
    return () => ctrl.abort();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, type, preset, from, to, productId]);

  const hasFilters = Boolean(search || type || preset || productId);

  return (
    <div>
      <Link href="/admin/stock" className="btn-ghost btn-sm -ml-2">
        <ArrowLeft size={15} /> Stock management
      </Link>
      <div className="mt-2">
        <h1 className="page-title">Stock movement history</h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Every addition, removal, sale and adjustment — in one record.
        </p>
      </div>

      {/* Filters */}
      <div className="mt-5 space-y-3">
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search saree, SKU, reason or sale number…"
            className="input pl-10 pr-10"
            aria-label="Search stock history"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-none text-slate-400 hover:bg-slate-100"
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <select value={type} onChange={(e) => setType(e.target.value)} className="input" aria-label="Movement type">
            {TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          <select value={preset} onChange={(e) => setPreset(e.target.value)} className="input" aria-label="Period">
            {PERIODS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
        {preset === 'custom' && (
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="h-from" className="label">
                From
              </label>
              <input id="h-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="input" />
            </div>
            <div>
              <label htmlFor="h-to" className="label">
                To
              </label>
              <input id="h-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="input" />
            </div>
          </div>
        )}
        {productId && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-none bg-brand-50 px-3 py-1.5 font-semibold text-brand-800 ring-1 ring-brand-100">
              Showing movements for one saree
            </span>
            <Link href="/admin/stock/history" className="text-brand-700 underline-offset-2 hover:underline">
              Show all sarees
            </Link>
          </div>
        )}
      </div>

      {/* List */}
      <div className="mt-5">
        {error ? (
          <ErrorState message={error} onRetry={() => void load()} />
        ) : loading && !data ? (
          <div className="space-y-3">
            {Array.from({ length: 7 }).map((_, i) => (
              <Skeleton key={i} className="h-[80px] rounded-none" />
            ))}
          </div>
        ) : data && data.items.length > 0 ? (
          <>
            <div className={cn('card overflow-hidden', loading && 'opacity-60 transition-opacity')}>
              <ul className="divide-y divide-slate-100">
                {data.items.map((m) => (
                  <li key={m.id} className="flex items-start gap-3 px-3.5 py-3.5 sm:items-center sm:gap-4 sm:px-5">
                    <ProductImage src={m.image} alt={m.productName} className="hidden h-14 w-11 shrink-0 rounded-none sm:block" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={cn('badge shrink-0', MOVEMENT_META[m.type as MovementType].cls)}>
                          {MOVEMENT_META[m.type as MovementType].label}
                        </span>
                        <Link href={`/admin/inventory/${m.productId}`} className="truncate text-sm font-bold text-ink hover:text-brand-700">
                          {m.productName}
                        </Link>
                      </div>
                      <p className="mt-1 truncate text-xs text-slate-500">
                        {m.colour} · {m.sku}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {m.reason || 'No note'}
                        {m.reference ? ` · Ref ${m.reference}` : ''}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {formatDateTime(m.createdAt)}
                        {m.userName ? ` · by ${m.userName}` : ''}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className={cn('text-base font-bold', m.quantity > 0 ? 'text-emerald-700' : 'text-rose-600')}>
                        {m.quantity > 0 ? '+' : ''}
                        {m.quantity}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">Balance {m.balanceAfter}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
          </>
        ) : (
          <div className="card">
            <EmptyState
              icon={History}
              title="No stock movements found"
              description={
                hasFilters
                  ? 'Try a different search, movement type or date range.'
                  : 'Stock additions, removals, sales and adjustments will appear here.'
              }
              action={
                hasFilters ? (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      setSearch('');
                      setType('');
                      setPreset('');
                      setFrom('');
                      setTo('');
                    }}
                  >
                    Clear filters
                  </button>
                ) : undefined
              }
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default function StockHistoryPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[40vh]">
          <PageLoader label="Loading stock history…" />
        </div>
      }
    >
      <HistoryInner />
    </Suspense>
  );
}
