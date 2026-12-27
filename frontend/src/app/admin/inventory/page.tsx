'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Grid2X2,
  List,
  Package,
  PackagePlus,
  QrCode,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { api, qs } from '@/lib/api';
import { formatINR, STOCK_META } from '@/lib/format';
import { useDebounced } from '@/lib/hooks';
import { canManageInventory } from '@/lib/permissions';
import type { InventoryRow, Paged } from '@/lib/types';
import { useAuth } from '@/components/providers';
import {
  EmptyState,
  ErrorState,
  Modal,
  Pagination,
  ProductImage,
  Skeleton,
  StockBadge,
  cn,
} from '@/components/ui';

interface Filters {
  status: string;
  published: string;
  fabric: string;
  colour: string;
  category: string;
  design: string;
  minPrice: string;
  maxPrice: string;
}

const EMPTY_FILTERS: Filters = {
  status: '',
  published: '',
  fabric: '',
  colour: '',
  category: '',
  design: '',
  minPrice: '',
  maxPrice: '',
};

const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'name', label: 'Name A–Z' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'stock_asc', label: 'Stock: low to high' },
  { value: 'stock_desc', label: 'Stock: high to low' },
];

const STATUS_OPTIONS = [
  { value: '', label: 'All stock' },
  { value: 'available', label: 'Available (any stock)' },
  { value: 'in_stock', label: 'Healthy stock' },
  { value: 'low_stock', label: 'Low stock' },
  { value: 'out_of_stock', label: 'Out of stock' },
];

interface FilterOptions {
  fabrics: string[];
  categories: string[];
  designs: string[];
  colours: string[];
}

export default function InventoryPage() {
  const { user } = useAuth();
  const canManage = user ? canManageInventory(user.role) : false;

  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [sheetOpen, setSheetOpen] = useState(false);

  const [options, setOptions] = useState<FilterOptions | null>(null);
  const [data, setData] = useState<Paged<InventoryRow> | null>(null);
  const [threshold, setThreshold] = useState(2);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const debouncedSearch = useDebounced(search, 350);

  // Restore the saved view preference.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('sf_inv_view');
      if (saved === 'list' || saved === 'grid') setView(saved);
    } catch {
      // ignore
    }
  }, []);

  const changeView = (v: 'grid' | 'list') => {
    setView(v);
    try {
      window.localStorage.setItem('sf_inv_view', v);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    let active = true;
    api<FilterOptions>('/products/filters')
      .then((res) => active && setOptions(res))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const load = useCallback(
    (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      return api<Paged<InventoryRow> & { threshold: number }>(
        `/products${qs({
          search: debouncedSearch || undefined,
          status: filters.status || undefined,
          published: filters.published || undefined,
          fabric: filters.fabric || undefined,
          colour: filters.colour || undefined,
          category: filters.category || undefined,
          design: filters.design || undefined,
          minPrice: filters.minPrice || undefined,
          maxPrice: filters.maxPrice || undefined,
          sort,
          page,
          limit: view === 'grid' ? 24 : 20,
        })}`,
        { signal },
      )
        .then((res) => {
          if (signal?.aborted) return;
          setData(res);
          setThreshold(res.threshold);
        })
        .catch((err: Error) => {
          if (err.name !== 'AbortError') setError(err.message || 'Could not load inventory.');
        })
        .finally(() => {
          if (!signal?.aborted) setLoading(false);
        });
    },
    [debouncedSearch, filters, sort, page, view],
  );

  const firstRun = useRef(true);
  useEffect(() => {
    const ctrl = new AbortController();
    void load(ctrl.signal);
    return () => ctrl.abort();
  }, [load]);

  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    setPage(1);
  }, [debouncedSearch, filters, sort, view]);

  const activeCount = useMemo(() => Object.values(filters).filter((v) => v !== '').length, [filters]);
  const setFilter = (key: keyof Filters, value: string) => setFilters((prev) => ({ ...prev, [key]: value }));
  const clearAll = () => {
    setFilters(EMPTY_FILTERS);
    setSearch('');
    setSort('newest');
  };

  const filterPanel = (
    <div className="space-y-5">
      <div>
        <label htmlFor="f-status" className="label">
          Stock status
        </label>
        <select id="f-status" value={filters.status} onChange={(e) => setFilter('status', e.target.value)} className="input">
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="f-published" className="label">
          Catalogue visibility
        </label>
        <select id="f-published" value={filters.published} onChange={(e) => setFilter('published', e.target.value)} className="input">
          <option value="">All sarees</option>
          <option value="true">Published (visible to customers)</option>
          <option value="false">Unpublished (draft)</option>
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="f-fabric" className="label">
            Fabric
          </label>
          <select id="f-fabric" value={filters.fabric} onChange={(e) => setFilter('fabric', e.target.value)} className="input">
            <option value="">All fabrics</option>
            {options?.fabrics.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="f-category" className="label">
            Category
          </label>
          <select id="f-category" value={filters.category} onChange={(e) => setFilter('category', e.target.value)} className="input">
            <option value="">All categories</option>
            {options?.categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="f-colour" className="label">
            Colour
          </label>
          <select id="f-colour" value={filters.colour} onChange={(e) => setFilter('colour', e.target.value)} className="input">
            <option value="">All colours</option>
            {options?.colours.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="f-design" className="label">
            Design
          </label>
          <select id="f-design" value={filters.design} onChange={(e) => setFilter('design', e.target.value)} className="input">
            <option value="">All designs</option>
            {options?.designs.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <p className="label">Selling price range</p>
        <div className="flex items-center gap-2">
          <input
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="Min ₹"
            value={filters.minPrice}
            onChange={(e) => setFilter('minPrice', e.target.value)}
            className="input"
            aria-label="Minimum price"
          />
          <span className="text-slate-400">–</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="Max ₹"
            value={filters.maxPrice}
            onChange={(e) => setFilter('maxPrice', e.target.value)}
            className="input"
            aria-label="Maximum price"
          />
        </div>
      </div>

      {activeCount > 0 && (
        <button type="button" onClick={() => setFilters(EMPTY_FILTERS)} className="btn-ghost btn-sm w-full">
          <RotateCcw size={14} /> Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <div>
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">Inventory</h1>
          <p className="mt-1.5 text-sm text-slate-500">
            {data ? `${data.total} saree variant${data.total === 1 ? '' : 's'} · each colour has its own SKU and stock` : 'Your sarees, colours and stock'}
          </p>
        </div>
        {canManage && (
          <div className="flex gap-2.5">
            <Link href="/admin/inventory/tags" className="btn-secondary hidden sm:inline-flex">
              <QrCode size={17} /> Print tags
            </Link>
            <Link href="/admin/inventory/new" className="btn-primary">
              <PackagePlus size={17} /> Add saree
            </Link>
          </div>
        )}
      </div>

      {/* Toolbar */}
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, SKU, colour, design, fabric…"
            className="input pl-10 pr-10"
            aria-label="Search inventory"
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
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setSheetOpen(true)} className="btn-secondary flex-1 sm:flex-none">
            <SlidersHorizontal size={16} /> Filters
            {activeCount > 0 && (
              <span className="grid h-5 min-w-[20px] place-items-center rounded-full bg-brand-700 px-1.5 text-[11px] font-bold text-white">
                {activeCount}
              </span>
            )}
          </button>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="input !w-auto min-w-0 flex-1 !px-3 sm:flex-none"
            aria-label="Sort inventory"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <div className="hidden items-center rounded-xl border border-slate-200 bg-white p-1 sm:flex">
            <button
              type="button"
              onClick={() => changeView('grid')}
              className={cn('grid h-9 w-9 place-items-center rounded-lg transition', view === 'grid' ? 'bg-brand-700 text-white' : 'text-slate-500 hover:bg-slate-100')}
              aria-label="Grid view"
            >
              <Grid2X2 size={16} />
            </button>
            <button
              type="button"
              onClick={() => changeView('list')}
              className={cn('grid h-9 w-9 place-items-center rounded-lg transition', view === 'list' ? 'bg-brand-700 text-white' : 'text-slate-500 hover:bg-slate-100')}
              aria-label="List view"
            >
              <List size={17} />
            </button>
          </div>
        </div>
      </div>

      {/* Active filter chips */}
      {activeCount > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {Object.entries(filters).map(([key, value]) => {
            if (!value) return null;
            let label: string = value;
            if (key === 'status') label = STATUS_OPTIONS.find((o) => o.value === value)?.label ?? value;
            if (key === 'published') label = value === 'true' ? 'Published' : 'Unpublished';
            if (key === 'minPrice') label = `Min ${formatINR(Number(value))}`;
            if (key === 'maxPrice') label = `Max ${formatINR(Number(value))}`;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key as keyof Filters, '')}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-brand-800 shadow-sm ring-1 ring-brand-200"
              >
                {label}
                <X size={13} />
              </button>
            );
          })}
        </div>
      )}

      {/* Content */}
      <div className="mt-5">
        {error ? (
          <ErrorState message={error} onRetry={() => void load()} />
        ) : loading && !data ? (
          view === 'grid' ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i}>
                  <Skeleton className="aspect-[3/4] w-full rounded-2xl" />
                  <Skeleton className="mt-2.5 h-4 w-3/4" />
                  <Skeleton className="mt-1.5 h-3 w-1/2" />
                  <Skeleton className="mt-1.5 h-4 w-20" />
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-[92px] rounded-2xl" />
              ))}
            </div>
          )
        ) : data && data.items.length > 0 ? (
          <>
            {view === 'grid' ? (
              <div className={cn('grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5', loading && 'opacity-60 transition-opacity')}>
                {data.items.map((item) => (
                  <Link
                    key={item.id}
                    href={`/admin/inventory/${item.productId}`}
                    className="group block overflow-hidden rounded-2xl border border-white/80 bg-white shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift"
                  >
                    <div className="relative">
                      <ProductImage src={item.image} alt={item.name} className="aspect-[3/4] w-full" imgClassName="transition-transform duration-500 group-hover:scale-[1.04]" />
                      <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
                        <span className={cn('badge shadow-sm', STOCK_META[item.stockStatus].cls)}>
                          <span className={cn('h-1.5 w-1.5 rounded-full', STOCK_META[item.stockStatus].dot)} />
                          {item.stockStatus === 'IN_STOCK' ? `${item.quantity} in stock` : STOCK_META[item.stockStatus].label}
                        </span>
                      </div>
                      {!item.published && (
                        <span className="badge absolute right-2 top-2 bg-white/95 text-slate-600 shadow-sm">Draft</span>
                      )}
                    </div>
                    <div className="p-3">
                      <p className="line-clamp-1 text-[13.5px] font-bold leading-snug text-ink">{item.name}</p>
                      <p className="mt-0.5 line-clamp-1 text-[11.5px] text-slate-500">
                        {item.colour} · {item.sku}
                      </p>
                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-brand-800">{formatINR(item.sellingPrice)}</span>
                        <span className="text-[11px] font-medium text-slate-400">Qty {item.quantity}</span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-1.5">
                        <span className="truncate text-[10.5px] font-medium text-slate-400">{item.fabric}</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className={cn('space-y-2.5', loading && 'opacity-60 transition-opacity')}>
                {data.items.map((item) => (
                  <Link
                    key={item.id}
                    href={`/admin/inventory/${item.productId}`}
                    className="flex items-center gap-3 rounded-2xl border border-white/80 bg-white p-3 shadow-soft transition hover:border-brand-200 hover:shadow-lift sm:gap-4 sm:p-3.5"
                  >
                    <ProductImage src={item.image} alt={item.name} className="h-[76px] w-[60px] shrink-0 rounded-xl sm:h-[84px] sm:w-[68px]" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <p className="truncate text-sm font-bold text-ink">{item.name}</p>
                        {!item.published && <span className="badge bg-slate-100 !px-2 !py-0.5 !text-[10px] text-slate-600">Draft</span>}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {item.colour} · {item.sku} · {item.fabric}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-brand-800">{formatINR(item.sellingPrice)}</span>
                        <StockBadge status={item.stockStatus} quantity={item.quantity} />
                      </div>
                    </div>
                    <div className="hidden shrink-0 text-right sm:block">
                      <p className="text-xs text-slate-500">{item.design}</p>
                      <p className="mt-0.5 text-xs text-slate-400">{item.category}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
            <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
          </>
        ) : (
          <div className="card">
            <EmptyState
              icon={Package}
              title={activeCount > 0 || search ? 'No sarees match these filters' : 'Your inventory is empty'}
              description={
                activeCount > 0 || search
                  ? 'Try a different search or clear the filters to see all sarees.'
                  : 'Add your first saree to start tracking stock, sales and your online catalogue.'
              }
              action={
                activeCount > 0 || search ? (
                  <button type="button" onClick={clearAll} className="btn-secondary">
                    Clear search and filters
                  </button>
                ) : canManage ? (
                  <Link href="/admin/inventory/new" className="btn-primary">
                    <PackagePlus size={17} /> Add your first saree
                  </Link>
                ) : undefined
              }
            />
          </div>
        )}
      </div>

      {/* Filters sheet */}
      <Modal
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Filter inventory"
        footer={
          <button type="button" className="btn-primary w-full" onClick={() => setSheetOpen(false)}>
            Show {data?.total ?? 0} saree variant{data?.total === 1 ? '' : 's'}
          </button>
        }
      >
        {filterPanel}
      </Modal>
    </div>
  );
}
