'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  MessageCircle,
  Minus,
  Plus,
  Search,
  ShoppingCart,
  Store,
  Trash2,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { api, ApiError, qs } from '@/lib/api';
import { formatINR } from '@/lib/format';
import { useDebounced } from '@/lib/hooks';
import type { InventoryRow, Paged, PaymentMethod, Sale, SalesChannel } from '@/lib/types';
import { useToast } from '@/components/providers';
import {
  EmptyState,
  FormError,
  ProductImage,
  Skeleton,
  StockBadge,
  cn,
} from '@/components/ui';

interface CartLine {
  variantId: string;
  productId: string;
  name: string;
  colour: string;
  sku: string;
  price: number;
  quantity: number;
  available: number;
}

interface PayLine {
  key: string;
  method: PaymentMethod;
  amount: string;
}

const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: 'CASH', label: 'Cash' },
  { value: 'UPI', label: 'UPI' },
  { value: 'CARD', label: 'Card' },
  { value: 'OTHER', label: 'Other' },
];

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

function newKey() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function newRequestId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

export default function NewSalePage() {
  const router = useRouter();
  const toast = useToast();
  const errorRef = useRef<HTMLDivElement>(null);
  const requestIdRef = useRef<string | null>(null);

  const [search, setSearch] = useState('');
  const [results, setResults] = useState<InventoryRow[] | null>(null);
  const [searching, setSearching] = useState(true);
  const [resultsError, setResultsError] = useState<string | null>(null);
  const [cart, setCart] = useState<CartLine[]>([]);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [channel, setChannel] = useState<SalesChannel>('STORE');
  const [notes, setNotes] = useState('');
  const [payments, setPayments] = useState<PayLine[]>([{ key: 'pay-1', method: 'CASH', amount: '' }]);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const debouncedSearch = useDebounced(search, 300);

  const loadResults = useCallback(
    (signal?: AbortSignal) => {
      setSearching(true);
      setResultsError(null);
      return api<Paged<InventoryRow>>(
        `/products${qs({ search: debouncedSearch || undefined, status: 'available', sort: 'newest', limit: 8 })}`,
        { signal },
      )
        .then((res) => {
          if (!signal?.aborted) setResults(res.items);
        })
        .catch((err: Error) => {
          if (err.name !== 'AbortError') setResultsError(err.message || 'Could not load sarees.');
        })
        .finally(() => {
          if (!signal?.aborted) setSearching(false);
        });
    },
    [debouncedSearch],
  );

  useEffect(() => {
    const ctrl = new AbortController();
    void loadResults(ctrl.signal);
    return () => ctrl.abort();
  }, [loadResults]);

  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [error]);

  const total = useMemo(
    () => round2(cart.reduce((sum, l) => sum + (Number.isFinite(l.price) ? l.price : 0) * l.quantity, 0)),
    [cart],
  );
  const totalPieces = useMemo(() => cart.reduce((sum, l) => sum + l.quantity, 0), [cart]);
  const paidTotal = useMemo(() => round2(payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0)), [payments]);
  const remaining = round2(total - paidTotal);

  /* ------------------------------- Cart ------------------------------- */

  const addToCart = (row: InventoryRow) => {
    if (row.quantity < 1) return;
    setError(null);
    const existing = cart.find((l) => l.variantId === row.id);
    if (existing) {
      const max = Math.min(row.quantity, existing.available);
      if (existing.quantity >= max) {
        toast.error(`Only ${max} piece${max === 1 ? '' : 's'} available for ${row.name} (${row.colour}).`);
        return;
      }
      setCart((prev) =>
        prev.map((l) => (l.variantId === row.id ? { ...l, quantity: l.quantity + 1, available: row.quantity } : l)),
      );
      return;
    }
    setCart((prev) => [
      ...prev,
      {
        variantId: row.id,
        productId: row.productId,
        name: row.name,
        colour: row.colour,
        sku: row.sku,
        price: row.sellingPrice,
        quantity: 1,
        available: row.quantity,
      },
    ]);
  };

  const changeQty = (variantId: string, next: number) => {
    setCart((prev) =>
      prev.map((l) => {
        if (l.variantId !== variantId) return l;
        const max = Math.min(l.available, 1000);
        if (next > max) {
          toast.error(`Only ${l.available} piece${l.available === 1 ? '' : 's'} available for ${l.name} (${l.colour}).`);
          return { ...l, quantity: max };
        }
        return { ...l, quantity: Math.max(1, next) };
      }),
    );
  };

  const changePrice = (variantId: string, value: string) => {
    const price = Math.max(0, Number(value) || 0);
    setCart((prev) => prev.map((l) => (l.variantId === variantId ? { ...l, price } : l)));
  };

  const removeLine = (variantId: string) => setCart((prev) => prev.filter((l) => l.variantId !== variantId));

  /* ------------------------------ Payments ------------------------------ */

  const payFull = (method: PaymentMethod) => {
    if (total <= 0) {
      toast.info('Add sarees to the cart first.');
      return;
    }
    setPayments([{ key: newKey(), method, amount: String(total) }]);
    setError(null);
  };

  const addPaymentRow = () => {
    if (payments.length >= 4) return;
    setPayments((prev) => [
      ...prev,
      {
        key: newKey(),
        method: prev.some((p) => p.method === 'CASH') ? 'UPI' : 'CASH',
        amount: remaining > 0 ? String(remaining) : '',
      },
    ]);
  };

  const updatePayment = (key: string, patch: Partial<PayLine>) =>
    setPayments((prev) => prev.map((p) => (p.key === key ? { ...p, ...patch } : p)));

  const removePayment = (key: string) =>
    setPayments((prev) => (prev.length > 1 ? prev.filter((p) => p.key !== key) : prev));

  /* ------------------------------- Submit ------------------------------- */

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!cart.length) {
      setError('Add at least one saree to the sale.');
      return;
    }
    if (total <= 0) {
      setError('The sale total must be more than ₹0. Check the selling prices.');
      return;
    }
    for (const p of payments) {
      const amount = Number(p.amount);
      if (!p.amount.trim() || !Number.isFinite(amount) || amount <= 0) {
        setError('Enter an amount greater than 0 for each payment row, or remove the extra row.');
        return;
      }
    }
    if (Math.abs(paidTotal - total) > 0.009) {
      setError(
        `Payment total (${formatINR(paidTotal)}) must equal the sale total (${formatINR(total)}). ${
          remaining > 0 ? `Balance due: ${formatINR(remaining)}.` : `Overpaid by ${formatINR(-remaining)}.`
        }`,
      );
      return;
    }
    if (customerPhone.trim() && !/^[0-9+\-\s]{6,20}$/.test(customerPhone.trim())) {
      setError('Enter a valid phone number using digits only, or leave it empty.');
      return;
    }

    setSubmitting(true);
    if (!requestIdRef.current) requestIdRef.current = newRequestId();

    try {
      const res = await api<{ sale: Sale }>('/sales', {
        method: 'POST',
        body: {
          customerName: customerName.trim() || null,
          customerPhone: customerPhone.trim() || null,
          channel,
          notes: notes.trim() || null,
          requestId: requestIdRef.current,
          items: cart.map((l) => ({ variantId: l.variantId, quantity: l.quantity, unitPrice: l.price })),
          payments: payments.map((p) => ({ method: p.method, amount: Number(p.amount) })),
        },
      });
      requestIdRef.current = null;
      toast.success(`Sale ${res.sale.saleNumber} recorded · ${formatINR(res.sale.totalAmount)}`);
      router.push(`/admin/sales/${res.sale.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not record the sale. Please try again.');
      setSubmitting(false);
      void loadResults();
    }
  };

  return (
    <div>
      <Link href="/admin/sales" className="btn-ghost btn-sm -ml-2">
        <ArrowLeft size={15} /> Sales
      </Link>
      <div className="mt-2">
        <h1 className="page-title">Record sale</h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Search a saree, add it to the cart, take payment and complete the sale. Stock is reduced automatically.
        </p>
      </div>

      {error && (
        <div ref={errorRef} className="mt-4 scroll-mt-24">
          <FormError message={error} />
        </div>
      )}

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Step 1: choose sarees */}
        <section className="card h-fit p-4 sm:p-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-7 w-7 place-items-center rounded-none bg-brand-700 text-xs font-bold text-white">1</span>
            <h2 className="text-[15px] font-bold text-ink">Choose sarees</h2>
          </div>

          <div className="relative mt-3.5">
            <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, SKU, colour, fabric…"
              className="input pl-10 pr-10"
              aria-label="Search available sarees"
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

          <div className="mt-3">
            {resultsError ? (
              <div className="rounded-none border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                {resultsError}{' '}
                <button type="button" onClick={() => void loadResults()} className="font-semibold underline">
                  Try again
                </button>
              </div>
            ) : searching && !results ? (
              <div className="space-y-2.5">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-[76px] rounded-none" />
                ))}
              </div>
            ) : results && results.length > 0 ? (
              <div className={cn('space-y-2.5', searching && 'opacity-60 transition-opacity')}>
                {results.map((row) => {
                  const inCart = cart.find((l) => l.variantId === row.id);
                  return (
                    <div key={row.id} className="flex items-center gap-3 rounded-none border border-slate-100 bg-white p-2.5">
                      <ProductImage src={row.image} alt={row.name} className="h-[64px] w-[52px] shrink-0 rounded-none" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-ink">{row.name}</p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {row.colour} · {row.sku}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-brand-800">{formatINR(row.sellingPrice)}</span>
                          <StockBadge status={row.stockStatus} quantity={row.quantity} />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => addToCart(row)}
                        className={cn('btn btn-sm shrink-0', inCart ? 'btn-secondary' : 'btn-primary')}
                      >
                        {inCart ? (
                          <>
                            <Check size={14} /> {inCart.quantity}
                          </>
                        ) : (
                          <>
                            <Plus size={15} /> Add
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                icon={Search}
                title={search ? 'No available saree matches this search' : 'No sarees available to sell'}
                description={
                  search
                    ? 'Check the spelling or search by SKU. Sold-out sarees are not listed here.'
                    : 'Add stock in inventory first. Only sarees with available stock can be sold.'
                }
                className="!py-8"
                action={
                  search ? (
                    <button type="button" className="btn-secondary btn-sm" onClick={() => setSearch('')}>
                      Clear search
                    </button>
                  ) : (
                    <Link href="/admin/inventory" className="btn-secondary btn-sm">
                      View inventory
                    </Link>
                  )
                }
              />
            )}
          </div>
        </section>

        {/* Steps 2-4 */}
        <div className="space-y-5">
          {/* Step 2: cart */}
          <section className="card p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="grid h-7 w-7 place-items-center rounded-none bg-brand-700 text-xs font-bold text-white">2</span>
                <h2 className="text-[15px] font-bold text-ink">Cart</h2>
              </div>
              {cart.length > 0 && (
                <span className="text-xs font-semibold text-slate-500">
                  {totalPieces} piece{totalPieces === 1 ? '' : 's'}
                </span>
              )}
            </div>

            {cart.length === 0 ? (
              <div className="mt-4 flex flex-col items-center rounded-none border border-dashed border-brand-200 bg-brand-50/50 px-4 py-7 text-center">
                <ShoppingCart size={22} className="text-brand-400" />
                <p className="mt-2 text-sm font-semibold text-slate-600">Your sale cart is empty</p>
                <p className="mt-0.5 text-xs text-slate-500">Tap “Add” on a saree to start the sale.</p>
              </div>
            ) : (
              <div className="mt-3.5 space-y-3">
                {cart.map((line) => {
                  const lineTotal = round2(line.price * line.quantity);
                  return (
                    <div key={line.variantId} className="rounded-none border border-slate-100 bg-white p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-ink">{line.name}</p>
                          <p className="mt-0.5 truncate text-xs text-slate-500">
                            {line.colour} · {line.sku} · {line.available} available
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeLine(line.variantId)}
                          className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                          aria-label={`Remove ${line.name}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3">
                        <div className="inline-flex items-center rounded-full border border-slate-200 bg-white">
                          <button
                            type="button"
                            onClick={() => changeQty(line.variantId, line.quantity - 1)}
                            disabled={line.quantity <= 1}
                            className="grid h-10 w-10 place-items-center rounded-full text-brand-800 disabled:opacity-40"
                            aria-label="Decrease quantity"
                          >
                            <Minus size={15} />
                          </button>
                          <span className="w-8 text-center text-sm font-bold">{line.quantity}</span>
                          <button
                            type="button"
                            onClick={() => changeQty(line.variantId, line.quantity + 1)}
                            disabled={line.quantity >= line.available}
                            className="grid h-10 w-10 place-items-center rounded-full text-brand-800 disabled:opacity-40"
                            aria-label="Increase quantity"
                          >
                            <Plus size={15} />
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <label htmlFor={`price-${line.variantId}`} className="text-xs font-medium text-slate-500">
                            Price ₹
                          </label>
                          <input
                            id={`price-${line.variantId}`}
                            type="number"
                            inputMode="decimal"
                            min={0}
                            step="0.01"
                            value={line.price}
                            onFocus={(e) => e.target.select()}
                            onChange={(e) => changePrice(line.variantId, e.target.value)}
                            className="input !min-h-[40px] w-[104px] !px-2.5 text-right !text-sm font-semibold"
                          />
                          <span className="w-[86px] text-right text-sm font-bold text-brand-800">{formatINR(lineTotal)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}

                <div className="flex items-center justify-between rounded-none bg-brand-50 px-4 py-3 ring-1 ring-brand-100">
                  <span className="text-sm font-semibold text-brand-800">Sale total</span>
                  <span className="text-xl font-bold text-brand-900">{formatINR(total)}</span>
                </div>
              </div>
            )}
          </section>

          <form onSubmit={onSubmit} className="space-y-5" noValidate>
            {/* Step 3: customer */}
            <section className="card p-4 sm:p-5">
              <div className="flex items-center gap-2.5">
                <span className="grid h-7 w-7 place-items-center rounded-none bg-brand-700 text-xs font-bold text-white">3</span>
                <h2 className="text-[15px] font-bold text-ink">Customer & channel</h2>
              </div>

              <div className="mt-3.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="sale-name" className="label">
                    Customer name <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <div className="relative">
                    <User size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      id="sale-name"
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Anjali Mehta"
                      className="input pl-10"
                      maxLength={100}
                      autoComplete="off"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="sale-phone" className="label">
                    Phone <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    id="sale-phone"
                    type="tel"
                    inputMode="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="e.g. 98765 43210"
                    className="input"
                    maxLength={20}
                    autoComplete="off"
                  />
                </div>
              </div>

              <div className="mt-4">
                <p className="label">Sales channel</p>
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      { value: 'STORE', label: 'In store', icon: Store, text: 'Customer bought at the shop' },
                      { value: 'WHATSAPP', label: 'WhatsApp', icon: MessageCircle, text: 'Order came on WhatsApp' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setChannel(opt.value)}
                      className={cn(
                        'flex min-h-[64px] flex-col items-start justify-center gap-0.5 rounded-none border px-3.5 text-left transition',
                        channel === opt.value
                          ? 'border-brand-700 bg-brand-50 ring-2 ring-brand-200'
                          : 'border-slate-200 bg-white hover:border-brand-300',
                      )}
                    >
                      <span className="flex items-center gap-2 text-sm font-bold text-ink">
                        <opt.icon size={16} className="text-brand-600" /> {opt.label}
                      </span>
                      <span className="text-[11px] text-slate-500">{opt.text}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4">
                <label htmlFor="sale-notes" className="label">
                  Notes <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  id="sale-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Blouse stitching pending, paid advance"
                  className="input"
                  maxLength={500}
                />
              </div>
            </section>

            {/* Step 4: payment */}
            <section className="card p-4 sm:p-5">
              <div className="flex items-center gap-2.5">
                <span className="grid h-7 w-7 place-items-center rounded-none bg-brand-700 text-xs font-bold text-white">4</span>
                <h2 className="text-[15px] font-bold text-ink">Payment</h2>
              </div>

              <div className="mt-3.5">
                <p className="text-xs font-semibold text-slate-500">Quick fill — pay the full amount by:</p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(['CASH', 'UPI', 'CARD'] as PaymentMethod[]).map((m) => (
                    <button key={m} type="button" onClick={() => payFull(m)} className="chip chip-idle min-h-[42px] font-semibold">
                      <Wallet size={14} /> {m === 'CASH' ? 'Cash' : m === 'UPI' ? 'UPI' : 'Card'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                {payments.map((p, index) => (
                  <div key={p.key} className="flex items-center gap-2">
                    <select
                      value={p.method}
                      onChange={(e) => updatePayment(p.key, { method: e.target.value as PaymentMethod })}
                      className="input !min-h-[46px] w-[112px] shrink-0 !px-3"
                      aria-label={`Payment ${index + 1} method`}
                    >
                      {PAYMENT_METHODS.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                    <div className="relative flex-1">
                      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400">₹</span>
                      <input
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step="0.01"
                        value={p.amount}
                        onChange={(e) => updatePayment(p.key, { amount: e.target.value })}
                        placeholder="Amount"
                        className="input pl-8 font-semibold"
                        aria-label={`Payment ${index + 1} amount`}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removePayment(p.key)}
                      disabled={payments.length <= 1}
                      className="grid h-[46px] w-[46px] shrink-0 place-items-center rounded-none border border-slate-200 bg-white text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                      aria-label="Remove payment row"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>

              {payments.length < 4 && (
                <button type="button" onClick={addPaymentRow} className="btn-ghost btn-sm mt-2 -ml-2">
                  <Plus size={15} /> Add split payment
                </button>
              )}

              <div className="mt-4 space-y-1.5 rounded-none bg-slate-50 px-4 py-3 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Sale total</span>
                  <span className="font-semibold text-ink">{formatINR(total)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Paid</span>
                  <span className="font-semibold text-ink">{formatINR(paidTotal)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-1.5">
                  <span className="font-semibold text-slate-700">{remaining >= 0 ? 'Balance due' : 'Overpaid by'}</span>
                  <span className={cn('font-bold', remaining === 0 ? 'text-emerald-700' : 'text-rose-600')}>
                    {formatINR(Math.abs(remaining))}
                    {remaining === 0 && cart.length > 0 && ' · matched'}
                  </span>
                </div>
              </div>
            </section>

            <button type="submit" className="btn-primary btn-lg w-full" disabled={submitting || cart.length === 0}>
              {submitting ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              ) : (
                <Check size={19} />
              )}
              Complete sale{cart.length > 0 ? ` · ${formatINR(total)}` : ''}
            </button>
            <p className="text-center text-xs text-slate-500">
              On completion, stock is reduced and a stock movement is recorded for each saree.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
