'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Image as ImageIcon, Layers, Star, Trash2, X } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { formatINR } from '@/lib/format';
import type { Product } from '@/lib/types';
import { useToast } from '@/components/providers';
import { ImageUploader, type NewImage } from '@/components/image-uploader';
import { Combobox } from '@/components/combobox';
import { Alert, FormError, Spinner, Toggle, cn } from '@/components/ui';
import { CATEGORY_PRESETS, COLOUR_PRESETS, DESIGN_PRESETS, FABRIC_PRESETS, mergeOptions } from '@/lib/saree-presets';

interface Options {
  fabrics: string[];
  categories: string[];
  designs: string[];
}

export default function NewSareePage() {
  const router = useRouter();
  const toast = useToast();
  const topRef = useRef<HTMLDivElement>(null);

  const [options, setOptions] = useState<Options>({ fabrics: [], categories: [], designs: [] });
  const [colours, setColours] = useState<string[]>([]);
  const [images, setImages] = useState<NewImage[]>([]);

  const fabricOptions = useMemo(() => mergeOptions(options.fabrics, FABRIC_PRESETS), [options.fabrics]);
  const categoryOptions = useMemo(() => mergeOptions(options.categories, CATEGORY_PRESETS), [options.categories]);
  const designOptions = useMemo(() => mergeOptions(options.designs, DESIGN_PRESETS), [options.designs]);
  const colourOptions = useMemo(() => mergeOptions(colours, COLOUR_PRESETS), [colours]);

  const [name, setName] = useState('');
  const [fabric, setFabric] = useState('');
  const [category, setCategory] = useState('');
  const [design, setDesign] = useState('');
  const [colour, setColour] = useState('');
  const [description, setDescription] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [initialQuantity, setInitialQuantity] = useState('1');
  const [trackingType, setTrackingType] = useState<'BULK' | 'INDIVIDUAL'>('BULK');
  const [published, setPublished] = useState(false);
  const [featured, setFeatured] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    api<Options & { colours?: string[] }>('/products/filters')
      .then((res) => {
        if (!active) return;
        setOptions({ fabrics: res.fabrics, categories: res.categories, designs: res.designs });
        setColours(res.colours ?? []);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const setCover = (key: string) =>
    setImages((prev) => {
      const picked = prev.find((i) => i.key === key);
      if (!picked) return prev;
      return [picked, ...prev.filter((i) => i.key !== key)];
    });

  const removeImage = (key: string) =>
    setImages((prev) => {
      const target = prev.find((i) => i.key === key);
      if (target) URL.revokeObjectURL(target.preview);
      return prev.filter((i) => i.key !== key);
    });

  const fail = (message: string) => {
    setError(message);
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) return fail('Please enter the saree name.');
    if (!colour.trim()) return fail('Please enter the colour of the first variant.');

    const price = Number(sellingPrice);
    if (!sellingPrice.trim() || !Number.isFinite(price) || price <= 0) return fail('Selling price must be a number greater than 0.');

    let cost: number | null = null;
    if (purchasePrice.trim() !== '') {
      cost = Number(purchasePrice);
      if (!Number.isFinite(cost) || cost < 0) return fail('Purchase price must be 0 or more. Leave it empty if unknown.');
    }

    const qty = Number(initialQuantity === '' ? '0' : initialQuantity);
    if (!Number.isInteger(qty) || qty < 0) return fail('Initial quantity must be a whole number, 0 or more.');

    setSubmitting(true);
    try {
      const res = await api<{ product: Product }>('/products', {
        method: 'POST',
        body: {
          name: name.trim(),
          fabric: fabric.trim(),
          category: category.trim(),
          design: design.trim(),
          colour: colour.trim(),
          description: description.trim() || null,
          defaultSellingPrice: price,
          purchasePrice: cost,
          initialQuantity: qty,
          trackingType,
          published,
          featured,
          images: images.map((img) => ({ url: img.url, publicId: img.publicId })),
        },
      });
      const sku = res.product.variants[0]?.sku;
      toast.success(`Saree added${sku ? ` · SKU ${sku}` : ''}`);
      router.push(`/admin/inventory/${res.product.id}`);
    } catch (err) {
      fail(err instanceof ApiError ? err.message : 'Could not save the saree. Please try again.');
      setSubmitting(false);
    }
  };

  const previewPrice = Number(sellingPrice);
  const previewCost = Number(purchasePrice);

  return (
    <div ref={topRef} className="scroll-mt-20">
      <Link href="/admin/inventory" className="btn-ghost btn-sm -ml-2">
        <ArrowLeft size={15} /> Inventory
      </Link>
      <div className="mt-2">
        <h1 className="page-title">Add new saree</h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Only the name, colour and selling price are needed. Everything else is optional. The SKU is generated automatically.
        </p>
      </div>

      <form onSubmit={onSubmit} className="mt-6 space-y-5" noValidate>
        {error && <FormError message={error} />}

        {/* Photos */}
        <section className="card p-4 sm:p-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
              <ImageIcon size={17} />
            </span>
            <div>
              <h2 className="text-[15px] font-bold text-ink">Product photos</h2>
              <p className="text-xs text-slate-500">The first photo is the cover. Add up to 10 photos.</p>
            </div>
          </div>

          <div className="mt-4">
            {images.length > 0 && (
              <div className="mb-4 grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-5">
                {images.map((img, index) => (
                  <div key={img.key} className="group relative overflow-hidden rounded-xl bg-brand-50 ring-1 ring-brand-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.preview} alt={`Photo ${index + 1}`} className="aspect-[3/4] w-full object-cover" />
                    {index === 0 && (
                      <span className="badge absolute left-1.5 top-1.5 bg-brand-700 !px-2 !py-0.5 !text-[9.5px] text-white shadow-sm">
                        <Star size={9} /> Cover
                      </span>
                    )}
                    <div className="absolute inset-x-1.5 bottom-1.5 flex justify-between gap-1 opacity-100 sm:opacity-0 sm:transition sm:group-hover:opacity-100">
                      {index !== 0 && (
                        <button
                          type="button"
                          onClick={() => setCover(img.key)}
                          className="grid h-8 w-8 place-items-center rounded-lg bg-white/95 text-brand-700 shadow-sm hover:bg-white"
                          aria-label="Set as cover photo"
                          title="Set as cover"
                        >
                          <Star size={14} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeImage(img.key)}
                        className="ml-auto grid h-8 w-8 place-items-center rounded-lg bg-white/95 text-rose-600 shadow-sm hover:bg-white"
                        aria-label="Remove photo"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <ImageUploader onUploaded={(imgs) => setImages((prev) => [...prev, ...imgs])} remaining={10 - images.length} />
          </div>
        </section>

        {/* Basic details */}
        <section className="card p-4 sm:p-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
              <Layers size={17} />
            </span>
            <div>
              <h2 className="text-[15px] font-bold text-ink">Saree details</h2>
              <p className="text-xs text-slate-500">How you and your customers will recognise this saree.</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="name" className="label">
                Saree name <span className="text-rose-500">*</span>
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Banarasi Silk Floral Saree"
                className="input"
                maxLength={120}
                required
              />
            </div>

            <div>
              <label htmlFor="fabric" className="label">
                Fabric <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <Combobox
                id="fabric"
                value={fabric}
                onChange={setFabric}
                options={fabricOptions}
                placeholder="Tap to pick, e.g. Banarasi Silk"
                maxLength={60}
                hint="Tap a suggestion, or type and press Tab to complete."
              />
            </div>

            <div>
              <label htmlFor="category" className="label">
                Category <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <Combobox
                id="category"
                value={category}
                onChange={setCategory}
                options={categoryOptions}
                placeholder="Tap to pick, e.g. Banarasi"
                maxLength={60}
                hint="Used for the SKU prefix, e.g. Banarasi → SF-BAN-0001."
              />
            </div>

            <div>
              <label htmlFor="design" className="label">
                Design <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <Combobox
                id="design"
                value={design}
                onChange={setDesign}
                options={designOptions}
                placeholder="Tap to pick, e.g. Floral"
                maxLength={80}
              />
            </div>

            <div>
              <label htmlFor="colour" className="label">
                Colour (first variant) <span className="text-rose-500">*</span>
              </label>
              <Combobox
                id="colour"
                value={colour}
                onChange={setColour}
                options={colourOptions}
                placeholder="Tap to pick, e.g. Red"
                maxLength={60}
                hint="More colours of the same design can be added later from the saree page."
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="description" className="label">
                Description <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Fabric feel, weave, border, blouse piece, occasion…"
                className="input min-h-[104px] resize-y"
                maxLength={4000}
              />
            </div>
          </div>
        </section>

        {/* Price & stock */}
        <section className="card p-4 sm:p-5">
          <h2 className="text-[15px] font-bold text-ink">Price & opening stock</h2>
          <p className="mt-0.5 text-xs text-slate-500">Stock quantity is set once here. Later changes use Stock management.</p>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="sellingPrice" className="label">
                Selling price (₹) <span className="text-rose-500">*</span>
              </label>
              <input
                id="sellingPrice"
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                placeholder="e.g. 4500"
                className="input"
                required
              />
              <p className="hint">Default price for all colour variants.</p>
            </div>
            <div>
              <label htmlFor="purchasePrice" className="label">
                Purchase price (₹) <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="purchasePrice"
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
                placeholder="What you paid"
                className="input"
              />
              <p className="hint">Used for profit reports. Leave empty if unknown — it is never treated as zero.</p>
            </div>
            <div>
              <label htmlFor="initialQuantity" className="label">
                Initial quantity <span className="text-rose-500">*</span>
              </label>
              <input
                id="initialQuantity"
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                value={initialQuantity}
                onChange={(e) => setInitialQuantity(e.target.value)}
                className="input"
                required
              />
              <p className="hint">Pieces you have now. Enter 0 if not counted yet.</p>
            </div>
          </div>

          {previewPrice > 0 && (
            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-brand-50 px-3 py-1.5 font-semibold text-brand-800 ring-1 ring-brand-100">
                Customer sees: {formatINR(previewPrice)}
              </span>
              {purchasePrice.trim() !== '' && Number.isFinite(previewCost) && previewCost >= 0 && (
                <span className={cn('rounded-full px-3 py-1.5 font-semibold ring-1', previewPrice - previewCost >= 0 ? 'bg-emerald-50 text-emerald-700 ring-emerald-100' : 'bg-rose-50 text-rose-700 ring-rose-100')}>
                  Expected margin per piece: {formatINR(previewPrice - previewCost)}
                </span>
              )}
            </div>
          )}

          <div className="mt-5">
            <p className="label">Tracking type</p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {(
                [
                  { value: 'BULK', title: 'Bulk count', text: 'Identical pieces share one count. Example: 5 red pieces → sell 1 → 4 left.' },
                  { value: 'INDIVIDUAL', title: 'Individual pieces', text: 'Each piece gets its own unit code for unique sarees.' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTrackingType(opt.value)}
                  className={cn(
                    'rounded-xl border p-3.5 text-left transition',
                    trackingType === opt.value ? 'border-brand-700 bg-brand-50 ring-2 ring-brand-200' : 'border-slate-200 bg-white hover:border-brand-300',
                  )}
                >
                  <span className="flex items-center gap-2 text-sm font-bold text-ink">
                    <span className={cn('grid h-4 w-4 place-items-center rounded-full border', trackingType === opt.value ? 'border-brand-700' : 'border-slate-300')}>
                      {trackingType === opt.value && <span className="h-2 w-2 rounded-full bg-brand-700" />}
                    </span>
                    {opt.title}
                  </span>
                  <span className="mt-1 block pl-6 text-xs leading-relaxed text-slate-500">{opt.text}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Visibility */}
        <section className="card space-y-4 p-4 sm:p-5">
          <h2 className="text-[15px] font-bold text-ink">Catalogue visibility</h2>
          <Toggle
            checked={published}
            onChange={setPublished}
            label="Publish to the customer website"
            description="Published, in-stock sarees appear in the public catalogue with WhatsApp enquiry."
          />
          <Toggle
            checked={featured}
            onChange={setFeatured}
            label="Feature on the home page"
            description="Featured sarees appear in the “Featured sarees” section of the website."
          />
          {featured && !published && (
            <Alert tone="info">Featured sarees are only shown on the website after they are published.</Alert>
          )}
        </section>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link href="/admin/inventory" className="btn-secondary sm:min-w-[130px]">
            Cancel
          </Link>
          <button type="submit" className="btn-primary btn-lg sm:min-w-[200px]" disabled={submitting}>
            {submitting && <Spinner size={18} />}
            Save saree
          </button>
        </div>
      </form>
    </div>
  );
}
