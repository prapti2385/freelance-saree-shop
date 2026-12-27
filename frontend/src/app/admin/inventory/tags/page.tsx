'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, Printer, QrCode, Search, X } from 'lucide-react';
import { api, qs } from '@/lib/api';
import { formatINR } from '@/lib/format';
import { useDebounced } from '@/lib/hooks';
import type { InventoryRow, Paged, Product } from '@/lib/types';
import { useToast } from '@/components/providers';
import {
  EmptyState,
  ErrorState,
  PageLoader,
  ProductImage,
  Skeleton,
  cn,
} from '@/components/ui';

interface TagData {
  key: string;
  name: string;
  colour: string;
  sku: string;
  price: number;
  qr: string;
}

interface ProductCard {
  productId: string;
  name: string;
  fabric: string;
  image: string | null;
  colours: string[];
  skus: string[];
}

function TagsInner() {
  const searchParams = useSearchParams();
  const toast = useToast();
  const preselect = searchParams.get('product');

  const [search, setSearch] = useState('');
  const [rows, setRows] = useState<InventoryRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [extra, setExtra] = useState<Record<string, string>>({});
  const [tags, setTags] = useState<TagData[]>([]);
  const [generating, setGenerating] = useState(false);

  const debouncedSearch = useDebounced(search, 350);

  const load = useCallback(
    (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      return api<Paged<InventoryRow>>(`/products${qs({ search: debouncedSearch || undefined, sort: 'newest', limit: 60 })}`, { signal })
        .then((res) => {
          if (!signal?.aborted) setRows(res.items);
        })
        .catch((err: Error) => {
          if (err.name !== 'AbortError') setError(err.message || 'Could not load sarees.');
        })
        .finally(() => {
          if (!signal?.aborted) setLoading(false);
        });
    },
    [debouncedSearch],
  );

  useEffect(() => {
    const ctrl = new AbortController();
    void load(ctrl.signal);
    return () => ctrl.abort();
  }, [load]);

  // Preselect a product when arriving from the saree details page.
  useEffect(() => {
    if (!preselect) return;
    const ids = preselect.split(',').filter(Boolean);
    if (!ids.length) return;
    setSelected((prev) => new Set([...prev, ...ids]));
    ids.forEach((id) => {
      api<{ product: Product }>(`/products/${id}`)
        .then((res) => setExtra((prev) => ({ ...prev, [id]: res.product.name })))
        .catch(() => undefined);
    });
  }, [preselect]);

  const cards = useMemo<ProductCard[]>(() => {
    const map = new Map<string, ProductCard>();
    for (const row of rows ?? []) {
      const card = map.get(row.productId) ?? {
        productId: row.productId,
        name: row.name,
        fabric: row.fabric,
        image: row.image,
        colours: [],
        skus: [],
      };
      if (!card.colours.includes(row.colour)) card.colours.push(row.colour);
      card.skus.push(row.sku);
      map.set(row.productId, card);
    }
    return Array.from(map.values());
  }, [rows]);

  const toggle = (productId: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });

  const generate = async () => {
    const ids = Array.from(selected);
    if (!ids.length) {
      toast.info('Select at least one saree to print tags.');
      return;
    }
    setGenerating(true);
    try {
      const results = await Promise.all(
        ids.map(async (id) => {
          const [productRes, qrRes] = await Promise.all([
            api<{ product: Product }>(`/products/${id}`),
            api<{ dataUrl: string }>(`/products/${id}/qr`),
          ]);
          const p = productRes.product;
          return p.variants.map<TagData>((v) => ({
            key: `${p.id}-${v.id}`,
            name: p.name,
            colour: v.colour,
            sku: v.sku,
            price: v.sellingPrice,
            qr: qrRes.dataUrl,
          }));
        }),
      );
      const flat = results.flat();
      setTags(flat);
      toast.success(`${flat.length} hang tag${flat.length === 1 ? '' : 's'} ready. Use Print to print them.`);
    } catch (err) {
      toast.error((err as Error).message || 'Could not generate tags.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div>
      <Link href="/admin/inventory" className="btn-ghost btn-sm -ml-2 no-print">
        <ArrowLeft size={15} /> Inventory
      </Link>
      <div className="mt-2 no-print">
        <h1 className="page-title">QR hang tags</h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-500">
          Optional: print a tag for a saree so customers or staff can scan it to open the saree page. Inventory works
          fully without QR codes.
        </p>
      </div>

      {/* Selection */}
      <div className="mt-5 no-print">
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search sarees to add to the tag sheet…"
            className="input pl-10 pr-10"
            aria-label="Search sarees"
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

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-slate-600">
            {selected.size} saree{selected.size === 1 ? '' : 's'} selected
          </span>
          <button type="button" onClick={() => setSelected(new Set())} className="text-brand-700 underline-offset-2 hover:underline">
            Clear selection
          </button>
          {Array.from(selected)
            .filter((id) => extra[id])
            .map((id) => (
              <span key={id} className="badge bg-brand-50 text-brand-800 border border-brand-100">
                {extra[id]}
              </span>
            ))}
        </div>

        {error ? (
          <div className="mt-4">
            <ErrorState message={error} onRetry={() => void load()} />
          </div>
        ) : loading && !rows ? (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-[84px] rounded-2xl" />
            ))}
          </div>
        ) : cards.length === 0 ? (
          <div className="card mt-4">
            <EmptyState icon={QrCode} title="No sarees found" description="Add sarees to inventory to print hang tags." />
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((card) => {
              const active = selected.has(card.productId);
              return (
                <button
                  key={card.productId}
                  type="button"
                  onClick={() => toggle(card.productId)}
                  className={cn(
                    'flex items-center gap-3 rounded-2xl border bg-white p-2.5 text-left shadow-soft transition',
                    active ? 'border-brand-600 ring-2 ring-brand-200' : 'border-white/80 hover:border-brand-200',
                  )}
                  aria-pressed={active}
                >
                  <ProductImage src={card.image} alt={card.name} className="h-[62px] w-[50px] shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-ink">{card.name}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">{card.colours.join(', ')}</p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-400">{card.skus.join(', ')}</p>
                  </div>
                  <span
                    className={cn(
                      'grid h-6 w-6 shrink-0 place-items-center rounded-full border transition',
                      active ? 'border-brand-700 bg-brand-700 text-white' : 'border-slate-300 bg-white text-transparent',
                    )}
                  >
                    <Check size={14} />
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <button type="button" onClick={() => void generate()} disabled={generating || selected.size === 0} className="btn-primary btn-lg sm:w-auto">
            <QrCode size={18} />
            {generating ? 'Generating…' : `Generate tags (${selected.size})`}
          </button>
          {tags.length > 0 && (
            <button type="button" onClick={() => window.print()} className="btn-secondary btn-lg sm:w-auto">
              <Printer size={18} /> Print tags
            </button>
          )}
        </div>
      </div>

      {/* Printable tags */}
      {tags.length > 0 && (
        <div className="print-area mt-8">
          <p className="mb-3 text-xs font-semibold text-slate-500 no-print">
            Preview · {tags.length} tag{tags.length === 1 ? '' : 's'} · each colour variant gets its own tag.
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 print:grid-cols-3">
            {tags.map((tag) => (
              <div key={tag.key} className="print-tag flex flex-col items-center rounded-2xl border border-brand-200 bg-white p-4 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={tag.qr} alt={`QR for ${tag.sku}`} className="h-28 w-28" />
                <p className="mt-2 line-clamp-2 font-display text-[15px] font-semibold leading-snug text-ink">{tag.name}</p>
                <p className="mt-1 text-xs font-semibold text-brand-700">{tag.colour}</p>
                <p className="mt-0.5 text-[11px] text-slate-500">SKU {tag.sku}</p>
                <p className="mt-1 text-sm font-bold text-brand-800">{formatINR(tag.price)}</p>
                <p className="mt-2 text-[9px] font-bold uppercase tracking-[0.18em] text-brand-300">SareeFlow</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function TagsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[40vh]">
          <PageLoader label="Loading tags…" />
        </div>
      }
    >
      <TagsInner />
    </Suspense>
  );
}
