'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, History, Minus, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { api, qs } from '@/lib/api';
import { formatINR } from '@/lib/format';
import { useDebounced } from '@/lib/hooks';
import type { InventoryRow, Paged } from '@/lib/types';
import { StockActionModal, type StockAction, type StockTarget } from '@/components/stock-action-modal';
import {
  EmptyState,
  ErrorState,
  PageLoader,
  Pagination,
  ProductImage,
  Skeleton,
  StockBadge,
  cn,
} from '@/components/ui';

const STATUS_CHIPS = [
  { value: '', label: 'All' },
  { value: 'low_stock', label: 'Low stock' },
  { value: 'out_of_stock', label: 'Out of stock' },
];

function StockInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const presetVariant = searchParams.get('variant');

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paged<InventoryRow> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [target, setTarget] = useState<StockTarget | null>(null);
  const [action, setAction] = useState<StockAction>('add');
  const [modalOpen, setModalOpen] = useState(false);

  const debouncedSearch = useDebounced(search, 350);
  const openedPreset = useRef(false);

  const load = useCallback(
    (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      return api<Paged<InventoryRow>>(
        `/products${qs({ search: debouncedSearch || undefined, status: status || undefined, sort: 'newest', page, limit: 15 })}`,
        { signal },
      )
        .then((res) => {
          if (!signal?.aborted) setData(res);
        })
        .catch((err: Error) => {
          if (err.name !== 'AbortError') setError(err.message || 'Could not load stock.');
        })
        .finally(() => {
          if (!signal?.aborted) setLoading(false);
        });
    },
    [debouncedSearch, status, page],
  );

  useEffect(() => {
    const ctrl = new AbortController();
    void load(ctrl.signal);
    return () => ctrl.abort();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status]);

  // Open a specific variant directly when arriving from a dashboard alert.
  useEffect(() => {
    if (!presetVariant || openedPreset.current) return;
    openedPreset.current = true;
    (async () => {
      try {
        const res = await api<{ variant: InventoryRow }>(`/variants/${presetVariant}`);
        const v = res.variant;
        setTarget({ id: v.id, name: v.name, colour: v.colour, sku: v.sku, quantity: v.quantity });
        setAction('add');
        setModalOpen(true);
      } catch {
        // The variant may no longer exist; the list still works.
      } finally {
        router.replace('/admin/stock');
      }
    })();
  }, [presetVariant, router]);

  const open = (row: InventoryRow, a: StockAction) => {
    setTarget({ id: row.id, name: row.name, colour: row.colour, sku: row.sku, quantity: row.quantity });
    setAction(a);
    setModalOpen(true);
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">Stock management</h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Add, remove or adjust pieces. Every change is saved in the stock history.
          </p>
        </div>
        <Link href="/admin/stock/history" className="btn-secondary">
          <History size={17} /> Movement history
        </Link>
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Find a saree by name, SKU, colour or fabric…"
            className="input pl-10 pr-10"
            aria-label="Search sarees"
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
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {STATUS_CHIPS.map((chip) => (
            <button
              key={chip.value}
              type="button"
              onClick={() => setStatus(chip.value)}
              className={cn('chip shrink-0', status === chip.value ? 'chip-active' : 'chip-idle')}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5">
        {error ? (
          <ErrorState message={error} onRetry={() => void load()} />
        ) : loading && !data ? (
          <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-[104px] rounded-none" />
            ))}
          </div>
        ) : data && data.items.length > 0 ? (
          <>
            <div className={cn('space-y-2.5', loading && 'opacity-60 transition-opacity')}>
              {data.items.map((row) => (
                <div key={row.id} className="card flex flex-col gap-3 p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex min-w-0 items-center gap-3">
                    <ProductImage src={row.image} alt={row.name} className="h-[68px] w-[54px] shrink-0 rounded-none" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink">{row.name}</p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {row.colour} · {row.sku}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <StockBadge status={row.stockStatus} quantity={row.quantity} />
                        <span className="text-xs font-semibold text-brand-800">{formatINR(row.sellingPrice)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 lg:flex lg:shrink-0 lg:items-center">
                    <button type="button" onClick={() => open(row, 'add')} className="btn-secondary btn-sm !text-emerald-700 hover:!bg-emerald-50">
                      <Plus size={15} /> Add
                    </button>
                    <button type="button" onClick={() => open(row, 'remove')} className="btn-secondary btn-sm !text-rose-600 hover:!bg-rose-50">
                      <Minus size={15} /> Remove
                    </button>
                    <button type="button" onClick={() => open(row, 'adjust')} className="btn-secondary btn-sm !text-amber-700 hover:!bg-amber-50">
                      <SlidersHorizontal size={14} /> Adjust
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
          </>
        ) : (
          <div className="card">
            <EmptyState
              icon={ArrowLeftRight}
              title={search || status ? 'No sarees match this search' : 'No sarees in inventory yet'}
              description={
                search || status
                  ? 'Try another name, SKU or clear the filter.'
                  : 'Add a saree first. Then you can add, remove and adjust its stock here.'
              }
              action={
                search || status ? (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      setSearch('');
                      setStatus('');
                    }}
                  >
                    Clear search and filters
                  </button>
                ) : (
                  <Link href="/admin/inventory/new" className="btn-primary">
                    Add saree
                  </Link>
                )
              }
            />
          </div>
        )}
      </div>

      <div className="mt-6 rounded-none border border-brand-100 bg-white px-4 py-3.5 text-xs leading-relaxed text-slate-500">
        <strong className="font-semibold text-brand-800">How stock works:</strong> each colour variant has its own count.
        0 pieces = out of stock, 1–2 pieces = low stock, more than 2 = available. Stock can never go below zero, and every
        sale reduces stock automatically.
      </div>

      <StockActionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        target={target}
        initialAction={action}
        onDone={(res) => {
          setData((prev) =>
            prev
              ? {
                  ...prev,
                  items: prev.items.map((row) => (row.id === res.variant.id ? { ...row, ...res.variant } : row)),
                }
              : prev,
          );
        }}
      />
    </div>
  );
}

export default function StockPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[40vh]">
          <PageLoader label="Loading stock…" />
        </div>
      }
    >
      <StockInner />
    </Suspense>
  );
}
