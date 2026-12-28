'use client';

import { FormEvent, useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import type { Product, Variant } from '@/lib/types';
import { useToast } from '@/components/providers';
import { FormError, Modal, Spinner, cn } from '@/components/ui';

function TrackingPicker({
  value,
  onChange,
  disabled,
}: {
  value: 'BULK' | 'INDIVIDUAL';
  onChange: (v: 'BULK' | 'INDIVIDUAL') => void;
  disabled?: boolean;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {(
        [
          { value: 'BULK', title: 'Bulk count', text: 'Identical pieces share one count.' },
          { value: 'INDIVIDUAL', title: 'Individual', text: 'Each piece gets a unit code.' },
        ] as const
      ).map((opt) => (
        <button
          key={opt.value}
          type="button"
          disabled={disabled}
          onClick={() => onChange(opt.value)}
          className={cn(
            'rounded-none border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-60',
            value === opt.value ? 'border-brand-700 bg-brand-50 ring-2 ring-brand-200' : 'border-slate-200 bg-white hover:border-brand-300',
          )}
        >
          <span className="block text-[13px] font-bold text-ink">{opt.title}</span>
          <span className="mt-0.5 block text-[11px] leading-relaxed text-slate-500">{opt.text}</span>
        </button>
      ))}
    </div>
  );
}

/** Edit colour, price, cost and tracking type of an existing variant. Never changes stock. */
export function VariantEditModal({
  open,
  onClose,
  variant,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  variant: Variant | null;
  onSaved: (variant: Variant) => void;
}) {
  const toast = useToast();
  const [colour, setColour] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [trackingType, setTrackingType] = useState<'BULK' | 'INDIVIDUAL'>('BULK');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !variant) return;
    setColour(variant.colour);
    setSellingPrice(String(variant.sellingPrice));
    setPurchasePrice(variant.purchasePrice != null ? String(variant.purchasePrice) : '');
    setTrackingType(variant.trackingType);
    setError(null);
  }, [open, variant]);

  if (!variant) return null;

  const trackingLocked = variant.quantity > 0;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!colour.trim()) return setError('Please enter the colour.');
    const price = Number(sellingPrice);
    if (!sellingPrice.trim() || !Number.isFinite(price) || price <= 0) return setError('Selling price must be greater than 0.');
    let cost: number | null = null;
    if (purchasePrice.trim() !== '') {
      cost = Number(purchasePrice);
      if (!Number.isFinite(cost) || cost < 0) return setError('Purchase price must be 0 or more. Leave it empty if unknown.');
    }
    setSaving(true);
    try {
      const res = await api<{ variant: Variant }>(`/variants/${variant.id}`, {
        method: 'PATCH',
        body: {
          colour: colour.trim(),
          sellingPrice: price,
          purchasePrice: cost,
          ...(trackingType !== variant.trackingType ? { trackingType } : {}),
        },
      });
      toast.success('Colour variant updated.');
      onSaved(res.variant);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the variant.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={saving ? () => undefined : onClose}
      title={`Edit ${variant.colour} variant`}
      footer={
        <button type="submit" form="variant-edit-form" className="btn-primary w-full" disabled={saving}>
          {saving && <Spinner size={17} />}
          Save changes
        </button>
      }
    >
      <form id="variant-edit-form" onSubmit={onSubmit} className="space-y-4" noValidate>
        {error && <FormError message={error} />}

        <div className="rounded-none bg-brand-50 px-3.5 py-2.5 text-xs text-brand-800 ring-1 ring-brand-100">
          SKU <span className="font-bold">{variant.sku}</span> · Stock is changed only from Stock management.
        </div>

        <div>
          <label htmlFor="ve-colour" className="label">
            Colour <span className="text-rose-500">*</span>
          </label>
          <input id="ve-colour" type="text" value={colour} onChange={(e) => setColour(e.target.value)} className="input" maxLength={60} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="ve-price" className="label">
              Selling price (₹) <span className="text-rose-500">*</span>
            </label>
            <input id="ve-price" type="number" inputMode="decimal" min={0} step="0.01" value={sellingPrice} onChange={(e) => setSellingPrice(e.target.value)} className="input" />
          </div>
          <div>
            <label htmlFor="ve-cost" className="label">
              Purchase price (₹)
            </label>
            <input id="ve-cost" type="number" inputMode="decimal" min={0} step="0.01" value={purchasePrice} onChange={(e) => setPurchasePrice(e.target.value)} placeholder="Optional" className="input" />
          </div>
        </div>

        <div>
          <p className="label">Tracking type</p>
          <TrackingPicker value={trackingType} onChange={setTrackingType} disabled={trackingLocked} />
          {trackingLocked && <p className="hint">Tracking type is locked while this variant has stock.</p>}
        </div>
      </form>
    </Modal>
  );
}

/** Add another colour variant to an existing design. Generates its own SKU. */
export function VariantAddModal({
  open,
  onClose,
  product,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  product: Product | null;
  onCreated: (variant: Variant, product: Product) => void;
}) {
  const toast = useToast();
  const [colour, setColour] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [initialQuantity, setInitialQuantity] = useState('0');
  const [trackingType, setTrackingType] = useState<'BULK' | 'INDIVIDUAL'>('BULK');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !product) return;
    setColour('');
    setSellingPrice(String(product.defaultSellingPrice));
    setPurchasePrice('');
    setInitialQuantity('0');
    setTrackingType(product.variants[0]?.trackingType ?? 'BULK');
    setError(null);
  }, [open, product]);

  if (!product) return null;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!colour.trim()) return setError('Please enter the colour.');
    if (product.variants.some((v) => v.colour.toLowerCase() === colour.trim().toLowerCase())) {
      return setError(`A ${colour.trim()} variant already exists for this saree.`);
    }
    const price = Number(sellingPrice);
    if (!sellingPrice.trim() || !Number.isFinite(price) || price <= 0) return setError('Selling price must be greater than 0.');
    let cost: number | null = null;
    if (purchasePrice.trim() !== '') {
      cost = Number(purchasePrice);
      if (!Number.isFinite(cost) || cost < 0) return setError('Purchase price must be 0 or more. Leave it empty if unknown.');
    }
    const qty = Number(initialQuantity === '' ? '0' : initialQuantity);
    if (!Number.isInteger(qty) || qty < 0) return setError('Initial quantity must be a whole number, 0 or more.');

    setSaving(true);
    try {
      const res = await api<{ variant: Variant; product: Product }>(`/products/${product.id}/variants`, {
        method: 'POST',
        body: {
          colour: colour.trim(),
          sellingPrice: price,
          purchasePrice: cost,
          trackingType,
          initialQuantity: qty,
        },
      });
      toast.success(`${res.variant.colour} variant added · SKU ${res.variant.sku}`);
      onCreated(res.variant, res.product);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not add the variant.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={saving ? () => undefined : onClose}
      title="Add colour variant"
      footer={
        <button type="submit" form="variant-add-form" className="btn-primary w-full" disabled={saving}>
          {saving && <Spinner size={17} />}
          Add variant
        </button>
      }
    >
      <form id="variant-add-form" onSubmit={onSubmit} className="space-y-4" noValidate>
        {error && <FormError message={error} />}
        <p className="text-xs leading-relaxed text-slate-500">
          Same design in a new colour. It gets its own SKU, price and stock count. Existing colours:{' '}
          <span className="font-semibold text-slate-700">{product.variants.map((v) => v.colour).join(', ')}</span>
        </p>

        <div>
          <label htmlFor="va-colour" className="label">
            New colour <span className="text-rose-500">*</span>
          </label>
          <input id="va-colour" type="text" value={colour} onChange={(e) => setColour(e.target.value)} placeholder="e.g. Blue" className="input" maxLength={60} autoFocus />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label htmlFor="va-price" className="label">
              Selling (₹) <span className="text-rose-500">*</span>
            </label>
            <input id="va-price" type="number" inputMode="decimal" min={0} step="0.01" value={sellingPrice} onChange={(e) => setSellingPrice(e.target.value)} className="input" />
          </div>
          <div>
            <label htmlFor="va-cost" className="label">
              Purchase (₹)
            </label>
            <input id="va-cost" type="number" inputMode="decimal" min={0} step="0.01" value={purchasePrice} onChange={(e) => setPurchasePrice(e.target.value)} placeholder="Optional" className="input" />
          </div>
          <div>
            <label htmlFor="va-qty" className="label">
              Quantity
            </label>
            <input id="va-qty" type="number" inputMode="numeric" min={0} step={1} value={initialQuantity} onChange={(e) => setInitialQuantity(e.target.value)} className="input" />
          </div>
        </div>

        <div>
          <p className="label">Tracking type</p>
          <TrackingPicker value={trackingType} onChange={setTrackingType} />
        </div>
      </form>
    </Modal>
  );
}
