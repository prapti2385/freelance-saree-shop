'use client';

import { FormEvent, useEffect, useState } from 'react';
import { Minus, Plus, SlidersHorizontal } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import type { Variant } from '@/lib/types';
import { useToast } from '@/components/providers';
import { FormError, Modal, Spinner, cn } from '@/components/ui';

export type StockAction = 'add' | 'remove' | 'adjust';

export interface StockTarget {
  id: string;
  name: string;
  colour: string;
  sku: string;
  quantity: number;
}

const ACTIONS: { key: StockAction; label: string; icon: typeof Plus; description: string }[] = [
  { key: 'add', label: 'Add stock', icon: Plus, description: 'New pieces arrived from the supplier.' },
  { key: 'remove', label: 'Remove stock', icon: Minus, description: 'Damaged, returned to supplier or missing pieces.' },
  { key: 'adjust', label: 'Adjust stock', icon: SlidersHorizontal, description: 'Correct the count after a physical check.' },
];

export function StockActionModal({
  open,
  onClose,
  target,
  initialAction = 'add',
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  target: StockTarget | null;
  initialAction?: StockAction;
  onDone: (result: { variant: Variant; message: string }) => void;
}) {
  const toast = useToast();
  const [action, setAction] = useState<StockAction>(initialAction);
  const [quantity, setQuantity] = useState('1');
  const [counted, setCounted] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !target) return;
    setAction(initialAction);
    setQuantity('1');
    setCounted(String(target.quantity));
    setReason('');
    setError(null);
  }, [open, target, initialAction]);

  if (!target) return null;

  const qty = Number.parseInt(quantity, 10);
  const newQty = Number.parseInt(counted, 10);
  const delta = action === 'adjust' ? (Number.isFinite(newQty) ? newQty - target.quantity : 0) : qty * (action === 'add' ? 1 : -1);
  const projected = target.quantity + delta;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (action === 'adjust') {
      if (!/^\d+$/.test(counted.trim())) return setError('Enter the counted quantity as a whole number (0 or more).');
      if (newQty === target.quantity) return setError('The counted quantity is the same as the current stock. Nothing to adjust.');
      if (reason.trim().length < 2) return setError('Please enter a reason for the adjustment.');
    } else {
      if (!/^\d+$/.test(quantity.trim()) || qty < 1) return setError('Enter a quantity of 1 or more.');
      if (action === 'remove' && qty > target.quantity) {
        return setError(`Only ${target.quantity} piece${target.quantity === 1 ? '' : 's'} available. You cannot remove more than that.`);
      }
      if (action === 'remove' && reason.trim().length < 2) return setError('Please enter a reason for removing stock.');
    }

    setSaving(true);
    try {
      let res: { variant: Variant; message: string };
      if (action === 'add') {
        res = await api('/stock/add', {
          method: 'POST',
          body: { variantId: target.id, quantity: qty, reason: reason.trim() || undefined },
        });
      } else if (action === 'remove') {
        res = await api('/stock/remove', {
          method: 'POST',
          body: { variantId: target.id, quantity: qty, reason: reason.trim() },
        });
      } else {
        res = await api('/stock/adjust', {
          method: 'POST',
          body: { variantId: target.id, newQuantity: newQty, reason: reason.trim() },
        });
      }
      toast.success(res.message);
      onDone(res);
      onClose();
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Could not update stock. Please try again.';
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={saving ? () => undefined : onClose}
      title="Manage stock"
      footer={
        <button type="submit" form="stock-action-form" className="btn-primary w-full" disabled={saving}>
          {saving && <Spinner size={17} />}
          {action === 'add' ? 'Add stock' : action === 'remove' ? 'Remove stock' : 'Save adjustment'}
        </button>
      }
    >
      <form id="stock-action-form" onSubmit={onSubmit} className="space-y-4" noValidate>
        <div className="flex items-center gap-3 rounded-none bg-brand-50 p-3 ring-1 ring-brand-100">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-ink">{target.name}</p>
            <p className="truncate text-xs text-slate-500">
              {target.colour} · {target.sku}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-[10px] font-bold uppercase tracking-wider text-brand-500">In stock</p>
            <p className="text-xl font-bold text-brand-800">{target.quantity}</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {ACTIONS.map((a) => (
            <button
              key={a.key}
              type="button"
              onClick={() => {
                setAction(a.key);
                setError(null);
                if (a.key === 'adjust') setCounted(String(target.quantity));
                else setQuantity('1');
              }}
              className={cn(
                'flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-none border px-2 text-xs font-semibold transition',
                action === a.key
                  ? 'border-brand-700 bg-brand-700 text-white '
                  : 'border-slate-200 bg-white text-slate-600 hover:border-brand-300',
              )}
            >
              <a.icon size={17} />
              {a.label}
            </button>
          ))}
        </div>
        <p className="text-xs leading-relaxed text-slate-500">{ACTIONS.find((a) => a.key === action)?.description}</p>

        {error && <FormError message={error} />}

        {action === 'adjust' ? (
          <div>
            <label htmlFor="stock-counted" className="label">
              Counted quantity (actual pieces on shelf)
            </label>
            <input
              id="stock-counted"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              value={counted}
              onChange={(e) => setCounted(e.target.value)}
              className="input text-lg font-bold"
              autoFocus
            />
          </div>
        ) : (
          <div>
            <label htmlFor="stock-qty" className="label">
              Quantity (pieces)
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQuantity(String(Math.max(1, (Number.isFinite(qty) ? qty : 1) - 1)))}
                className="grid h-[46px] w-[46px] shrink-0 place-items-center rounded-none border border-slate-200 bg-white text-brand-800 hover:bg-brand-50"
                aria-label="Decrease quantity"
              >
                <Minus size={17} />
              </button>
              <input
                id="stock-qty"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="input text-center text-lg font-bold"
                autoFocus
              />
              <button
                type="button"
                onClick={() => setQuantity(String((Number.isFinite(qty) && qty > 0 ? qty : 0) + 1))}
                className="grid h-[46px] w-[46px] shrink-0 place-items-center rounded-none border border-slate-200 bg-white text-brand-800 hover:bg-brand-50"
                aria-label="Increase quantity"
              >
                <Plus size={17} />
              </button>
            </div>
            <div className="mt-2 flex gap-2">
              {[1, 2, 3, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setQuantity(String(n))}
                  className="chip chip-idle min-h-[32px] px-3 text-xs"
                >
                  {action === 'add' ? '+' : '−'}
                  {n}
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <label htmlFor="stock-reason" className="label">
            {action === 'add' ? (
              <>
                Note <span className="font-normal text-slate-400">(optional)</span>
              </>
            ) : (
              <>
                Reason <span className="text-rose-500">*</span>
              </>
            )}
          </label>
          <input
            id="stock-reason"
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={
              action === 'add'
                ? 'e.g. New lot from Jaipur supplier'
                : action === 'remove'
                  ? 'e.g. Damaged piece, returned to supplier'
                  : 'e.g. Physical stock check'
            }
            className="input"
            maxLength={200}
          />
        </div>

        {Number.isFinite(projected) && projected >= 0 && delta !== 0 && (
          <div className="flex items-center justify-between rounded-none bg-slate-50 px-3.5 py-3 text-sm">
            <span className="text-slate-600">Stock after this change</span>
            <span className="font-bold text-ink">
              {target.quantity} → <span className={projected === 0 ? 'text-rose-600' : 'text-brand-800'}>{projected}</span>
            </span>
          </div>
        )}
        {Number.isFinite(projected) && projected < 0 && (
          <p className="text-xs font-semibold text-rose-600">Stock cannot go below zero.</p>
        )}
      </form>
    </Modal>
  );
}
