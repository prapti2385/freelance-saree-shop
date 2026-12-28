'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Search, SlidersHorizontal, X, PackageSearch, RotateCcw } from 'lucide-react';
import { api, qs } from '@/lib/api';
import { useDebounced } from '@/lib/hooks';
import { formatINR } from '@/lib/format';
import type { Paged, PublicFilters, PublicProduct } from '@/lib/types';
import { ShopProductCard } from '@/components/shop/product-card';
import { EmptyState, ErrorState, Modal, Pagination, Skeleton, cn } from '@/components/ui';

interface Filters {
  colour: string;
  fabric: string;
  category: string;
  design: string;
  minPrice: string;
  maxPrice: string;
}

const EMPTY_FILTERS: Filters = { colour: '', fabric: '', category: '', design: '', minPrice: '', maxPrice: '' };

const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'name', label: 'Name: A to Z' },
];

interface CatalogueInnerProps {
  initialData: Paged<PublicProduct> | null;
  initialCategory: string;
  initialSearch: string;
  shopName: string;
}

export function CatalogueInner({ initialData, initialCategory, initialSearch, shopName }: CatalogueInnerProps) {
  const [filters, setFilters] = useState<Filters>({ ...EMPTY_FILTERS, category: initialCategory });
  const [search, setSearch] = useState(initialSearch);
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [sheetOpen, setSheetOpen] = useState(false);

  const [options, setOptions] = useState<PublicFilters | null>(null);
  const [data, setData] = useState<Paged<PublicProduct> | null>(initialData);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState<string | null>(null);
  const skipFirstLoad = useRef(Boolean(initialData));

  const debouncedSearch = useDebounced(search, 350);

  useEffect(() => {
    let active = true;
    api<PublicFilters>('/public/filters')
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
      return api<Paged<PublicProduct>>(
        `/public/products${qs({
          search: debouncedSearch || undefined,
          colour: filters.colour || undefined,
          fabric: filters.fabric || undefined,
          category: filters.category || undefined,
          design: filters.design || undefined,
          minPrice: filters.minPrice || undefined,
          maxPrice: filters.maxPrice || undefined,
          sort,
          page,
          limit: 12,
        })}`,
        { signal },
      )
        .then((res) => {
          if (!signal?.aborted) setData(res);
        })
        .catch((err: Error) => {
          if (err.name !== 'AbortError') setError(err.message || 'Could not load the collection.');
        })
        .finally(() => {
          if (!signal?.aborted) setLoading(false);
        });
    },
    [debouncedSearch, filters, sort, page],
  );

  useEffect(() => {
    // The first page already came from the server.
    if (skipFirstLoad.current) {
      skipFirstLoad.current = false;
      return;
    }
    const ctrl = new AbortController();
    void load(ctrl.signal);
    return () => ctrl.abort();
  }, [load]);

  // Reset to page 1 whenever the query changes.
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, filters, sort]);

  const activeCount = useMemo(
    () => Object.values(filters).filter((v) => v !== '').length,
    [filters],
  );

  const setFilter = (key: keyof Filters, value: string) => setFilters((prev) => ({ ...prev, [key]: value }));
  const clearFilters = () => {
    setFilters(EMPTY_FILTERS);
    setSearch('');
    setSort('newest');
  };

  const filterPanel = (
    <div className="space-y-6">
      <div>
        <p className="label">Colour</p>
        <div className="flex flex-wrap gap-2">
          {options?.colours.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setFilter('colour', filters.colour === c ? '' : c)}
              className={cn('chip', filters.colour === c ? 'chip-active' : 'chip-idle')}
            >
              {c}
            </button>
          ))}
          {!options && <Skeleton className="h-9 w-24 rounded-full" />}
        </div>
      </div>

      {options && options.fabrics.length > 0 && (
        <div>
          <p className="label">Fabric</p>
          <div className="flex flex-wrap gap-2">
            {options.fabrics.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter('fabric', filters.fabric === f ? '' : f)}
                className={cn('chip', filters.fabric === f ? 'chip-active' : 'chip-idle')}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      )}

      {options && options.categories.length > 0 && (
        <div>
          <p className="label">Category</p>
          <div className="flex flex-wrap gap-2">
            {options.categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setFilter('category', filters.category === c ? '' : c)}
                className={cn('chip', filters.category === c ? 'chip-active' : 'chip-idle')}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      )}

      {options && options.designs.length > 0 && (
        <div>
          <p className="label">Design</p>
          <div className="flex flex-wrap gap-2">
            {options.designs.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setFilter('design', filters.design === d ? '' : d)}
                className={cn('chip', filters.design === d ? 'chip-active' : 'chip-idle')}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <p className="label">Price range</p>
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
        {options && options.maxPrice > 0 && (
          <p className="hint">
            Available from {formatINR(options.minPrice)} to {formatINR(options.maxPrice)}
          </p>
        )}
      </div>

      {activeCount > 0 && (
        <button type="button" onClick={clearFilters} className="btn-ghost btn-sm w-full">
          <RotateCcw size={14} /> Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <div className="bg-white">
      {/* Page header */}
      <section className="relative overflow-hidden border-b border-brand-200/70 bg-brand-50">
        <div aria-hidden className="weave-blue pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-10 sm:px-6 lg:px-8 lg:pb-12 lg:pt-14">
          <p className="section-label">Our collection</p>
          <h1 className="mt-2 font-display text-4xl font-normal tracking-tight text-ink sm:text-5xl">The saree collection</h1>
          <p className="mt-3 max-w-xl text-[15.5px] leading-[1.8] text-slate-600">
            The saree collection at {shopName} shows every saree in our shop. Found something you like? Add it to your
            enquiry cart and send us the list on WhatsApp.
          </p>
          <div className="relative mt-6 max-w-xl">
            <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, colour, fabric or design…"
              className="input !min-h-[52px] !rounded-none !border-brand-300 pl-11 pr-11 text-base shadow-none"
              aria-label="Search sarees"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center text-slate-400 hover:text-brand-800"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto flex max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:px-8">
        {/* Desktop filter sidebar */}
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="sticky top-24 border border-brand-200 bg-white p-5">
            <div className="mb-4 flex items-center justify-between border-b border-brand-200 pb-3">
              <h2 className="font-display text-xl font-normal text-ink">Filters</h2>
              {activeCount > 0 && (
                <span className="badge bg-brand-700 text-white">{activeCount}</span>
              )}
            </div>
            {filterPanel}
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          {/* Toolbar */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-500">
              {loading && !data ? 'Loading…' : `${data?.total ?? 0} saree${(data?.total ?? 0) === 1 ? '' : 's'}`}
              {filters.category ? ` in ${filters.category}` : ''}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSheetOpen(true)}
                className="btn-secondary btn-sm lg:hidden"
              >
                <SlidersHorizontal size={15} /> Filters
                {activeCount > 0 && (
                  <span className="grid h-5 min-w-[20px] place-items-center rounded-none bg-brand-700 px-1.5 text-[11px] font-bold text-white">
                    {activeCount}
                  </span>
                )}
              </button>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="input !min-h-[36px] w-auto !rounded-none !py-1.5 !text-[13px]"
                aria-label="Sort sarees"
              >
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Active chips */}
          {activeCount > 0 && (
            <div className="mb-5 flex flex-wrap gap-2">
              {Object.entries(filters).map(([key, value]) =>
                value ? (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFilter(key as keyof Filters, '')}
                    className="inline-flex items-center gap-1.5 rounded-none bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800 ring-1 ring-brand-100"
                  >
                    {key === 'minPrice' ? `Min ${formatINR(Number(value))}` : key === 'maxPrice' ? `Max ${formatINR(Number(value))}` : value}
                    <X size={13} />
                  </button>
                ) : null,
              )}
            </div>
          )}

          {error ? (
            <ErrorState message={error} onRetry={() => void load()} />
          ) : loading && !data ? (
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:gap-x-7 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i}>
                  <Skeleton className="aspect-[3/4] w-full rounded-none" />
                  <Skeleton className="mt-3 h-3 w-16" />
                  <Skeleton className="mt-2 h-4 w-3/4" />
                  <Skeleton className="mt-2 h-4 w-20" />
                </div>
              ))}
            </div>
          ) : data && data.items.length > 0 ? (
            <>
              <div className={cn('grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:gap-x-7 xl:grid-cols-4', loading && 'opacity-60 transition-opacity')}>
                {data.items.map((p) => (
                  <ShopProductCard key={p.id} product={p} />
                ))}
              </div>
              <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
            </>
          ) : (
            <EmptyState
              icon={PackageSearch}
              title="No sarees match your search"
              description="Try a different colour, fabric or price range. New stock arrives regularly."
              action={
                <button type="button" onClick={clearFilters} className="btn-primary">
                  Clear all filters
                </button>
              }
            />
          )}
        </div>
      </div>

      {/* Mobile filter sheet */}
      <Modal
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Filter sarees"
        footer={
          <div className="flex gap-2.5">
            <button type="button" className="btn-secondary flex-1" onClick={clearFilters}>
              Clear
            </button>
            <button type="button" className="btn-primary flex-1" onClick={() => setSheetOpen(false)}>
              Show {data?.total ?? 0} saree{data?.total === 1 ? '' : 's'}
            </button>
          </div>
        }
      >
        {filterPanel}
      </Modal>
    </div>
  );
}

