'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Boxes,
  Clock3,
  Eye,
  EyeOff,
  History,
  Minus,
  Pencil,
  Plus,
  QrCode,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { api, ApiError, qs } from '@/lib/api';
import {
  formatDate,
  formatINR,
  formatDateTime,
  MOVEMENT_META,
} from '@/lib/format';
import { canManageInventory } from '@/lib/permissions';
import type { Movement, Paged, Product, Variant } from '@/lib/types';
import { useAuth, useToast } from '@/components/providers';
import { StockActionModal, type StockAction, type StockTarget } from '@/components/stock-action-modal';
import { VariantAddModal, VariantEditModal } from '@/components/variant-modals';
import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Modal,
  PageLoader,
  ProductImage,
  StockBadge,
  cn,
} from '@/components/ui';

export default function SareeDetailsPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const router = useRouter();
  const toast = useToast();
  const { user } = useAuth();
  const canManage = user ? canManageInventory(user.role) : false;

  const [product, setProduct] = useState<Product | null>(null);
  const [threshold, setThreshold] = useState(2);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [mainImage, setMainImage] = useState(0);
  const [stockTarget, setStockTarget] = useState<StockTarget | null>(null);
  const [stockAction, setStockAction] = useState<StockAction>('add');
  const [stockOpen, setStockOpen] = useState(false);
  const [editVariant, setEditVariant] = useState<Variant | null>(null);
  const [addVariantOpen, setAddVariantOpen] = useState(false);
  const [deleteVariant, setDeleteVariant] = useState<Variant | null>(null);
  const [deletingVariant, setDeletingVariant] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [qr, setQr] = useState<{ url: string; dataUrl: string } | null>(null);
  const [qrLoading, setQrLoading] = useState(false);
  const [togglingPublish, setTogglingPublish] = useState(false);

  const loadMovements = useCallback(async () => {
    if (!id) return;
    try {
      const res = await api<Paged<Movement>>(`/stock/movements${qs({ productId: id, limit: 6 })}`);
      setMovements(res.items);
    } catch {
      // Movement preview is not critical.
    }
  }, [id]);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api<{ product: Product; threshold: number }>(`/products/${id}`);
      setProduct(res.product);
      setThreshold(res.threshold);
      setMainImage(0);
      void loadMovements();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load this saree.');
    } finally {
      setLoading(false);
    }
  }, [id, loadMovements]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalStock = useMemo(() => product?.variants.reduce((sum, v) => sum + v.quantity, 0) ?? 0, [product]);

  const openStock = (v: Variant, action: StockAction) => {
    if (!product) return;
    setStockTarget({ id: v.id, name: product.name, colour: v.colour, sku: v.sku, quantity: v.quantity });
    setStockAction(action);
    setStockOpen(true);
  };

  const openQr = async () => {
    if (!id) return;
    setQrOpen(true);
    if (qr) return;
    setQrLoading(true);
    try {
      const res = await api<{ url: string; dataUrl: string }>(`/products/${id}/qr`);
      setQr(res);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not create the QR code.');
    } finally {
      setQrLoading(false);
    }
  };

  const togglePublished = async () => {
    if (!product) return;
    setTogglingPublish(true);
    try {
      const res = await api<{ product: Product }>(`/products/${product.id}`, {
        method: 'PATCH',
        body: { published: !product.published },
      });
      setProduct(res.product);
      toast.success(res.product.published ? 'Published to the customer website.' : 'Hidden from the customer website.');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not update the catalogue status.');
    } finally {
      setTogglingPublish(false);
    }
  };

  const confirmDeleteVariant = async () => {
    if (!deleteVariant || !product) return;
    setDeletingVariant(true);
    try {
      await api(`/variants/${deleteVariant.id}`, { method: 'DELETE' });
      setProduct({ ...product, variants: product.variants.filter((v) => v.id !== deleteVariant.id) });
      toast.success(`${deleteVariant.colour} variant deleted.`);
      setDeleteVariant(null);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not delete the variant.');
    } finally {
      setDeletingVariant(false);
    }
  };

  const confirmArchive = async () => {
    if (!product) return;
    setArchiving(true);
    try {
      await api(`/products/${product.id}`, { method: 'DELETE' });
      toast.success('Saree archived and removed from the catalogue.');
      router.replace('/admin/inventory');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not archive the saree.');
      setArchiving(false);
      setArchiveOpen(false);
    }
  };

  if (loading) return <PageLoader label="Loading saree…" />;

  if (error || !product) {
    return (
      <div>
        <Link href="/admin/inventory" className="btn-ghost btn-sm -ml-2">
          <ArrowLeft size={15} /> Inventory
        </Link>
        <div className="mt-4">
          <ErrorState message={error || 'Saree not found.'} onRetry={() => void load()} />
        </div>
      </div>
    );
  }

  const cover = product.images[mainImage]?.url ?? product.images[0]?.url ?? null;

  return (
    <div>
      <Link href="/admin/inventory" className="btn-ghost btn-sm -ml-2">
        <ArrowLeft size={15} /> Inventory
      </Link>

      {/* Header */}
      <div className="mt-2 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="section-label">{product.category}</span>
            {product.published ? (
              <span className="badge bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Published
              </span>
            ) : (
              <span className="badge bg-slate-100 text-slate-600 border border-slate-200">Draft</span>
            )}
            {product.featured && <span className="badge bg-amber-50 text-amber-800 border border-amber-200">Featured</span>}
          </div>
          <h1 className="page-title mt-2">{product.name}</h1>
          <p className="mt-1.5 text-sm text-slate-500">
            {product.design} · {product.fabric} · Added {formatDate(product.createdAt)}
          </p>
        </div>

        {canManage && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={openQr} className="btn-secondary btn-sm">
              <QrCode size={15} /> QR
            </button>
            <button type="button" onClick={togglePublished} disabled={togglingPublish} className="btn-secondary btn-sm">
              {product.published ? <EyeOff size={15} /> : <Eye size={15} />}
              {product.published ? 'Unpublish' : 'Publish'}
            </button>
            <Link href={`/admin/inventory/${product.id}/edit`} className="btn-primary btn-sm">
              <Pencil size={15} /> Edit saree
            </Link>
          </div>
        )}
      </div>

      {/* Gallery + info */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <div className="overflow-hidden rounded-3xl bg-brand-50 shadow-soft ring-1 ring-brand-100/70">
            <ProductImage src={cover} alt={product.name} className="aspect-[4/5] w-full" />
          </div>
          {product.images.length > 1 && (
            <div className="no-scrollbar mt-3 flex gap-2.5 overflow-x-auto pb-1">
              {product.images.map((img, i) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setMainImage(i)}
                  className={cn(
                    'h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-brand-50 ring-2 ring-offset-2 transition',
                    i === mainImage ? 'ring-brand-600' : 'ring-transparent hover:ring-brand-200',
                  )}
                  aria-label={`View photo ${i + 1}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div className="card p-4 sm:p-5">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total stock</p>
                <p className="mt-1 text-2xl font-bold text-ink">{totalStock}</p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Colours</p>
                <p className="mt-1 text-2xl font-bold text-ink">{product.variants.length}</p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Default price</p>
                <p className="mt-1 text-lg font-bold leading-8 text-ink">{formatINR(product.defaultSellingPrice)}</p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Low-stock limit</p>
                <p className="mt-1 text-2xl font-bold text-ink">{threshold}</p>
              </div>
            </div>
          </div>

          <div className="card p-4 sm:p-5">
            <h2 className="text-[15px] font-bold text-ink">About this saree</h2>
            {product.description ? (
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">{product.description}</p>
            ) : (
              <p className="mt-2 text-sm italic text-slate-400">No description added.</p>
            )}
            <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-100 bg-slate-100 text-sm sm:grid-cols-3">
              {[
                ['Fabric', product.fabric || '—'],
                ['Design', product.design || '—'],
                ['Category', product.category || '—'],
              ].map(([label, value]) => (
                <div key={label} className="bg-white px-3.5 py-2.5">
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</dt>
                  <dd className="mt-0.5 font-medium text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          {canManage && (
            <div className="flex flex-wrap gap-2">
              {product.published && (
                <Link href={`/catalogue/${product.id}`} target="_blank" className="btn-secondary btn-sm">
                  <Eye size={15} /> View on website
                </Link>
              )}
              <button
                type="button"
                onClick={() => setArchiveOpen(true)}
                disabled={totalStock > 0}
                title={totalStock > 0 ? 'Sell or remove the remaining stock before archiving.' : 'Archive this saree'}
                className="btn-danger-soft btn-sm disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Trash2 size={15} /> Archive saree
              </button>
              {totalStock > 0 && (
                <span className="self-center text-[11px] text-slate-500">Archiving is available after all stock is sold or removed.</span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Variants */}
      <section className="mt-9">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">Colours & stock</h2>
            <p className="mt-1 text-sm text-slate-500">
              Each colour is a variant with its own SKU, price and stock count.
            </p>
          </div>
          {canManage && (
            <button type="button" onClick={() => setAddVariantOpen(true)} className="btn-secondary btn-sm">
              <Plus size={15} /> Add colour variant
            </button>
          )}
        </div>

        <div className="mt-4 space-y-3">
          {product.variants.map((v) => (
            <div key={v.id} className="card p-4">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-[13px] font-bold text-brand-700 ring-1 ring-brand-100">
                      {v.colour.slice(0, 1).toUpperCase()}
                    </span>
                    <h3 className="text-base font-bold text-ink">{v.colour}</h3>
                    <span className="badge bg-slate-100 text-slate-600 border border-slate-200">SKU {v.sku}</span>
                    <span className="badge bg-brand-50 text-brand-700 border border-brand-100">
                      {v.trackingType === 'BULK' ? 'Bulk count' : 'Individual pieces'}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                    <div>
                      <span className="text-xs text-slate-500">Selling </span>
                      <span className="font-bold text-brand-800">{formatINR(v.sellingPrice)}</span>
                    </div>
                    {v.purchasePrice !== undefined && (
                      <div>
                        <span className="text-xs text-slate-500">Purchase </span>
                        <span className="font-semibold text-slate-700">
                          {v.purchasePrice === null ? 'Not recorded' : formatINR(v.purchasePrice)}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500">Stock </span>
                      <StockBadge status={v.stockStatus} quantity={v.quantity} />
                    </div>
                  </div>
                </div>

                {canManage && (
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center rounded-xl border border-slate-200 bg-white p-1">
                      <button type="button" onClick={() => openStock(v, 'add')} className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 text-xs font-bold text-emerald-700 transition hover:bg-emerald-50">
                        <Plus size={15} /> Add
                      </button>
                      <span className="h-5 w-px bg-slate-200" />
                      <button type="button" onClick={() => openStock(v, 'remove')} className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 text-xs font-bold text-rose-600 transition hover:bg-rose-50">
                        <Minus size={15} /> Remove
                      </button>
                      <span className="h-5 w-px bg-slate-200" />
                      <button type="button" onClick={() => openStock(v, 'adjust')} className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 text-xs font-bold text-amber-700 transition hover:bg-amber-50">
                        <SlidersHorizontal size={14} /> Adjust
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditVariant(v)}
                      className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-brand-300 hover:text-brand-700"
                      aria-label={`Edit ${v.colour} variant`}
                      title="Edit colour, price or cost"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteVariant(v)}
                      className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                      aria-label={`Delete ${v.colour} variant`}
                      title="Delete variant"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Recent movements */}
      <section className="mt-9">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">Recent stock movements</h2>
            <p className="mt-1 text-sm text-slate-500">Every stock change for this saree is recorded.</p>
          </div>
          <Link href={`/admin/stock/history?productId=${product.id}`} className="btn-ghost btn-sm">
            <History size={15} /> Full history
          </Link>
        </div>

        <div className="card mt-4 overflow-hidden">
          {movements.length === 0 ? (
            <EmptyState icon={Clock3} title="No stock movements yet" description="Stock changes will appear here." className="!py-9" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {movements.map((m) => (
                <li key={m.id} className="flex items-center gap-3 px-4 py-3">
                  <span className={cn('badge shrink-0', MOVEMENT_META[m.type].cls)}>{MOVEMENT_META[m.type].label}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-700">
                      {m.colour}
                      {m.reason ? ` · ${m.reason}` : ''}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {formatDateTime(m.createdAt)}
                      {m.reference ? ` · ${m.reference}` : ''}
                      {m.userName ? ` · ${m.userName}` : ''}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className={cn('text-sm font-bold', m.quantity > 0 ? 'text-emerald-700' : 'text-rose-600')}>
                      {m.quantity > 0 ? '+' : ''}
                      {m.quantity}
                    </p>
                    <p className="text-[11px] text-slate-400">Balance {m.balanceAfter}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Modals */}
      <StockActionModal
        open={stockOpen}
        onClose={() => setStockOpen(false)}
        target={stockTarget}
        initialAction={stockAction}
        onDone={(res) => {
          setProduct((prev) =>
            prev
              ? {
                  ...prev,
                  variants: prev.variants.map((v) =>
                    v.id === res.variant.id ? { ...v, ...res.variant } : v,
                  ),
                }
              : prev,
          );
          void loadMovements();
        }}
      />

      <VariantEditModal
        open={Boolean(editVariant)}
        onClose={() => setEditVariant(null)}
        variant={editVariant}
        onSaved={(updated) => {
          setProduct((prev) =>
            prev ? { ...prev, variants: prev.variants.map((v) => (v.id === updated.id ? updated : v)) } : prev,
          );
        }}
      />

      <VariantAddModal
        open={addVariantOpen}
        onClose={() => setAddVariantOpen(false)}
        product={product}
        onCreated={(_variant, updated) => {
          setProduct(updated);
          void loadMovements();
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteVariant)}
        title={`Delete ${deleteVariant?.colour ?? ''} variant?`}
        message={
          deleteVariant && deleteVariant.quantity > 0
            ? `This variant still has ${deleteVariant.quantity} piece${deleteVariant.quantity === 1 ? '' : 's'} in stock. Remove the stock first, then delete it.`
            : 'This removes the colour variant and its SKU. Variants with sales history cannot be deleted. This cannot be undone.'
        }
        confirmLabel="Delete variant"
        danger
        loading={deletingVariant}
        onClose={() => setDeleteVariant(null)}
        onConfirm={() => void confirmDeleteVariant()}
      />

      <ConfirmDialog
        open={archiveOpen}
        title="Archive this saree?"
        message="The saree is hidden from inventory and the customer website. Sales history is kept. You can restore it later from the edit page."
        confirmLabel="Archive saree"
        danger
        loading={archiving}
        onClose={() => setArchiveOpen(false)}
        onConfirm={() => void confirmArchive()}
      />

      <Modal open={qrOpen} onClose={() => setQrOpen(false)} title="QR code for this saree" size="sm">
        {qrLoading ? (
          <div className="flex h-56 items-center justify-center">
            <Boxes className="animate-pulse text-brand-300" size={36} />
          </div>
        ) : qr ? (
          <div className="flex flex-col items-center text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr.dataUrl} alt="QR code for this saree" className="h-52 w-52 rounded-2xl border border-slate-100 bg-white p-2 shadow-sm" />
            <p className="mt-3 font-display text-lg font-semibold text-ink">{product.name}</p>
            <p className="mt-1 text-xs text-slate-500">Scan with a phone camera to open this saree on the customer website.</p>
            <div className="mt-4 grid w-full grid-cols-2 gap-2.5">
              <Link href={`/admin/inventory/tags?product=${product.id}`} className="btn-secondary">
                Print hang tag
              </Link>
              <a href={qr.url} target="_blank" rel="noopener noreferrer" className="btn-primary">
                Open link
              </a>
            </div>
            <p className="mt-3 text-[11px] text-slate-400">QR codes are optional. Inventory works fully without them.</p>
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-slate-500">QR code could not be loaded.</p>
        )}
      </Modal>
    </div>
  );
}
