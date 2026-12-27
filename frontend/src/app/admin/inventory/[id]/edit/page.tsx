'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Info,
  Pencil,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { formatINR } from '@/lib/format';
import type { Product, ProductImage as ProductImageData, Variant } from '@/lib/types';
import { useToast } from '@/components/providers';
import { ImageUploader, type NewImage } from '@/components/image-uploader';
import { Combobox } from '@/components/combobox';
import { VariantAddModal, VariantEditModal } from '@/components/variant-modals';
import { CATEGORY_PRESETS, DESIGN_PRESETS, FABRIC_PRESETS, mergeOptions } from '@/lib/saree-presets';
import {
  Alert,
  ConfirmDialog,
  ErrorState,
  FormError,
  PageLoader,
  ProductImage,
  StockBadge,
  Toggle,
  cn,
} from '@/components/ui';

export default function EditSareePage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const router = useRouter();
  const toast = useToast();
  const topRef = useRef<HTMLDivElement>(null);

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [options, setOptions] = useState<{ fabrics: string[]; categories: string[]; designs: string[] }>({
    fabrics: [],
    categories: [],
    designs: [],
  });

  const fabricOptions = useMemo(() => mergeOptions(options.fabrics, FABRIC_PRESETS), [options.fabrics]);
  const categoryOptions = useMemo(() => mergeOptions(options.categories, CATEGORY_PRESETS), [options.categories]);
  const designOptions = useMemo(() => mergeOptions(options.designs, DESIGN_PRESETS), [options.designs]);

  const [name, setName] = useState('');
  const [fabric, setFabric] = useState('');
  const [category, setCategory] = useState('');
  const [design, setDesign] = useState('');
  const [description, setDescription] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [published, setPublished] = useState(false);
  const [featured, setFeatured] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);
  const [deleteImage, setDeleteImage] = useState<ProductImageData | null>(null);
  const [deletingImage, setDeletingImage] = useState(false);
  const [editVariant, setEditVariant] = useState<Variant | null>(null);
  const [addVariantOpen, setAddVariantOpen] = useState(false);
  const [restoring, setRestoring] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setLoadError(null);
    try {
      const res = await api<{ product: Product }>(`/products/${id}`);
      const p = res.product;
      setProduct(p);
      setName(p.name);
      setFabric(p.fabric);
      setCategory(p.category);
      setDesign(p.design);
      setDescription(p.description ?? '');
      setSellingPrice(String(p.defaultSellingPrice));
      setPublished(p.published);
      setFeatured(p.featured);
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : 'Could not load this saree.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    let active = true;
    api<{ fabrics: string[]; categories: string[]; designs: string[] }>('/products/filters')
      .then((res) => {
        if (active) setOptions({ fabrics: res.fabrics, categories: res.categories, designs: res.designs });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const fail = (message: string) => {
    setError(message);
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setError(null);
    if (name.trim().length < 2) return fail('Please enter the saree name.');
    const price = Number(sellingPrice);
    if (!sellingPrice.trim() || !Number.isFinite(price) || price <= 0) return fail('Selling price must be greater than 0.');

    setSaving(true);
    try {
      const res = await api<{ product: Product }>(`/products/${product.id}`, {
        method: 'PATCH',
        body: {
          name: name.trim(),
          fabric: fabric.trim(),
          category: category.trim(),
          design: design.trim(),
          description: description.trim() || null,
          defaultSellingPrice: price,
          published,
          featured,
          archived: false,
        },
      });
      setProduct(res.product);
      toast.success('Saree details saved. Stock was not changed.');
      router.push(`/admin/inventory/${product.id}`);
    } catch (err) {
      fail(err instanceof ApiError ? err.message : 'Could not save changes.');
      setSaving(false);
    }
  };

  const reorderImages = async (nextIds: string[]) => {
    if (!product) return;
    setImageBusy(true);
    try {
      const res = await api<{ product: Product }>(`/products/${product.id}/images/reorder`, {
        method: 'PATCH',
        body: { imageIds: nextIds },
      });
      setProduct({ ...product, images: res.product.images });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not reorder photos.');
      void load();
    } finally {
      setImageBusy(false);
    }
  };

  const moveImage = (index: number, dir: -1 | 1) => {
    if (!product) return;
    const target = index + dir;
    if (target < 0 || target >= product.images.length) return;
    const ids = product.images.map((i) => i.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    void reorderImages(ids);
  };

  const setCover = (index: number) => {
    if (!product || index === 0) return;
    const ids = product.images.map((i) => i.id);
    const [picked] = ids.splice(index, 1);
    void reorderImages([picked, ...ids]);
  };

  const onImagesUploaded = async (imgs: NewImage[]) => {
    if (!product || imgs.length === 0) return;
    setImageBusy(true);
    try {
      const res = await api<{ product: Product }>(`/products/${product.id}/images`, {
        method: 'POST',
        body: { images: imgs.map((i) => ({ url: i.url, publicId: i.publicId })) },
      });
      setProduct({ ...product, images: res.product.images });
      imgs.forEach((i) => URL.revokeObjectURL(i.preview));
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not attach the photos.');
    } finally {
      setImageBusy(false);
    }
  };

  const confirmDeleteImage = async () => {
    if (!product || !deleteImage) return;
    setDeletingImage(true);
    try {
      await api(`/products/${product.id}/images/${deleteImage.id}`, { method: 'DELETE' });
      setProduct({ ...product, images: product.images.filter((i) => i.id !== deleteImage.id) });
      toast.success('Photo removed.');
      setDeleteImage(null);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not remove the photo.');
    } finally {
      setDeletingImage(false);
    }
  };

  const restore = async () => {
    if (!product) return;
    setRestoring(true);
    try {
      const res = await api<{ product: Product }>(`/products/${product.id}`, { method: 'PATCH', body: { archived: false } });
      setProduct(res.product);
      toast.success('Saree restored to inventory.');
      void load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not restore the saree.');
    } finally {
      setRestoring(false);
    }
  };

  if (loading) return <PageLoader label="Loading saree…" />;

  if (loadError || !product) {
    return (
      <div>
        <Link href="/admin/inventory" className="btn-ghost btn-sm -ml-2">
          <ArrowLeft size={15} /> Inventory
        </Link>
        <div className="mt-4">
          <ErrorState message={loadError || 'Saree not found.'} onRetry={() => void load()} />
        </div>
      </div>
    );
  }

  return (
    <div ref={topRef} className="scroll-mt-20">
      <Link href={`/admin/inventory/${product.id}`} className="btn-ghost btn-sm -ml-2">
        <ArrowLeft size={15} /> Saree details
      </Link>
      <div className="mt-2">
        <h1 className="page-title">Edit saree</h1>
        <p className="mt-1.5 text-sm text-slate-500">{product.name}</p>
      </div>

      <div className="mt-5">
        <Alert tone="info">
          <strong className="font-semibold">Editing never changes stock.</strong> Product information, photos and prices
          are updated here. To add, remove or adjust pieces, use Stock management.
        </Alert>
      </div>

      {product.archived && (
        <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-amber-900">
            This saree is <strong>archived</strong>. It is hidden from inventory and the website. Saving this form also restores it.
          </p>
          <button type="button" onClick={() => void restore()} disabled={restoring} className="btn-secondary btn-sm shrink-0">
            Restore to inventory
          </button>
        </div>
      )}

      <form onSubmit={onSubmit} className="mt-5 space-y-5" noValidate>
        {error && <FormError message={error} />}

        {/* Photos */}
        <section className="card p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-bold text-ink">Photos</h2>
              <p className="mt-0.5 text-xs text-slate-500">Up to 10 photos. The first photo is the cover.</p>
            </div>
            <ImageUploader
              compact
              label="Add photos"
              remaining={10 - product.images.length}
              onUploaded={(imgs) => void onImagesUploaded(imgs)}
            />
          </div>

          {product.images.length === 0 ? (
            <div className="mt-4">
              <ImageUploader onUploaded={(imgs) => void onImagesUploaded(imgs)} remaining={10} />
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {product.images.map((img, index) => (
                <div key={img.id} className="overflow-hidden rounded-2xl border border-brand-100 bg-white shadow-sm">
                  <div className="relative">
                    <ProductImage src={img.url} alt={`${product.name} photo ${index + 1}`} className="aspect-[3/4] w-full" />
                    {index === 0 ? (
                      <span className="badge absolute left-2 top-2 bg-brand-700 text-white shadow-sm">
                        <Star size={10} /> Cover
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setCover(index)}
                        disabled={imageBusy}
                        className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-brand-800 shadow-sm transition hover:bg-white disabled:opacity-50"
                      >
                        <Star size={11} /> Set cover
                      </button>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-1 p-1.5">
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => moveImage(index, -1)}
                        disabled={index === 0 || imageBusy}
                        className="grid h-9 w-9 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                        aria-label="Move photo left"
                      >
                        <ChevronLeft size={17} />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveImage(index, 1)}
                        disabled={index === product.images.length - 1 || imageBusy}
                        className="grid h-9 w-9 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                        aria-label="Move photo right"
                      >
                        <ChevronRight size={17} />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeleteImage(img)}
                      className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                      aria-label="Delete photo"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Details */}
        <section className="card p-4 sm:p-5">
          <h2 className="text-[15px] font-bold text-ink">Saree details</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="e-name" className="label">
                Saree name <span className="text-rose-500">*</span>
              </label>
              <input id="e-name" type="text" value={name} onChange={(e) => setName(e.target.value)} className="input" maxLength={120} />
            </div>
            <div>
              <label htmlFor="e-fabric" className="label">
                Fabric <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <Combobox id="e-fabric" value={fabric} onChange={setFabric} options={fabricOptions} placeholder="Tap to pick, e.g. Banarasi Silk" maxLength={60} />
            </div>
            <div>
              <label htmlFor="e-category" className="label">
                Category <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <Combobox id="e-category" value={category} onChange={setCategory} options={categoryOptions} placeholder="Tap to pick, e.g. Banarasi" maxLength={60} />
            </div>
            <div>
              <label htmlFor="e-design" className="label">
                Design <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <Combobox id="e-design" value={design} onChange={setDesign} options={designOptions} placeholder="Tap to pick, e.g. Floral" maxLength={80} />
            </div>
            <div>
              <label htmlFor="e-price" className="label">
                Default selling price (₹) <span className="text-rose-500">*</span>
              </label>
              <input id="e-price" type="number" inputMode="decimal" min={0} step="0.01" value={sellingPrice} onChange={(e) => setSellingPrice(e.target.value)} className="input" />
              <p className="hint">Used as the suggested price when you add a new colour. Existing variants keep their own price.</p>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="e-description" className="label">
                Description
              </label>
              <textarea id="e-description" value={description} onChange={(e) => setDescription(e.target.value)} className="input min-h-[104px] resize-y" maxLength={4000} />
            </div>
          </div>
        </section>

        {/* Visibility */}
        <section className="card space-y-4 p-4 sm:p-5">
          <h2 className="text-[15px] font-bold text-ink">Catalogue visibility</h2>
          <Toggle checked={published} onChange={setPublished} label="Publish to the customer website" description="Shown in the public catalogue when it has stock." />
          <Toggle checked={featured} onChange={setFeatured} label="Feature on the home page" description="Featured sarees appear on the website home page." />
        </section>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link href={`/admin/inventory/${product.id}`} className="btn-secondary sm:min-w-[130px]">
            Cancel
          </Link>
          <button type="submit" className="btn-primary btn-lg sm:min-w-[200px]" disabled={saving}>
            {saving && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
            Save changes
          </button>
        </div>
      </form>

      {/* Variants (stock is managed separately) */}
      <section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">Colour variants</h2>
            <p className="mt-1 text-sm text-slate-500">Edit colour, price and cost. Use Stock management for quantities.</p>
          </div>
          <div className="flex gap-2">
            <Link href="/admin/stock" className="btn-secondary btn-sm">
              <ArrowLeftRight size={15} /> Stock management
            </Link>
            <button type="button" onClick={() => setAddVariantOpen(true)} className="btn-primary btn-sm">
              <Plus size={15} /> Add colour
            </button>
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          {product.variants.map((v) => (
            <div key={v.id} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[15px] font-bold text-ink">{v.colour}</h3>
                  <span className="badge bg-slate-100 text-slate-600 border border-slate-200">SKU {v.sku}</span>
                  <StockBadge status={v.stockStatus} quantity={v.quantity} />
                </div>
                <p className="mt-1.5 text-sm text-slate-600">
                  Selling <span className="font-semibold text-brand-800">{formatINR(v.sellingPrice)}</span>
                  {v.purchasePrice !== undefined && (
                    <>
                      {' · '}Purchase{' '}
                      <span className="font-medium">{v.purchasePrice === null ? 'not recorded' : formatINR(v.purchasePrice)}</span>
                    </>
                  )}
                  {' · '}
                  {v.trackingType === 'BULK' ? 'Bulk count' : 'Individual pieces'}
                </p>
              </div>
              <button type="button" onClick={() => setEditVariant(v)} className="btn-secondary btn-sm shrink-0">
                <Pencil size={14} /> Edit variant
              </button>
            </div>
          ))}
        </div>
        <p className="mt-3 flex items-start gap-1.5 text-xs text-slate-500">
          <Info size={14} className="mt-0.5 shrink-0" /> Variant quantities are shown here for reference only. They change only through stock operations and sales.
        </p>
      </section>

      {/* Modals */}
      <ConfirmDialog
        open={Boolean(deleteImage)}
        title="Delete this photo?"
        message="The photo is removed from this saree and cannot be recovered."
        confirmLabel="Delete photo"
        danger
        loading={deletingImage}
        onClose={() => setDeleteImage(null)}
        onConfirm={() => void confirmDeleteImage()}
      />

      <VariantEditModal
        open={Boolean(editVariant)}
        onClose={() => setEditVariant(null)}
        variant={editVariant}
        onSaved={(updated) => {
          setProduct((prev) => (prev ? { ...prev, variants: prev.variants.map((v) => (v.id === updated.id ? updated : v)) } : prev));
        }}
      />

      <VariantAddModal
        open={addVariantOpen}
        onClose={() => setAddVariantOpen(false)}
        product={product}
        onCreated={(_variant, updated) => setProduct(updated)}
      />
    </div>
  );
}
