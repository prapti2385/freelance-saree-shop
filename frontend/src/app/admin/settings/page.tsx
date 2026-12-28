'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Building2, Coins, MessageCircle, Save, Store } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useToast } from '@/components/providers';
import type { Settings } from '@/lib/types';
import { Alert, ErrorState, FormError, PageLoader, Skeleton, Spinner } from '@/components/ui';

export default function SettingsPage() {
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [shopName, setShopName] = useState('');
  const [tagline, setTagline] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [lowStockThreshold, setLowStockThreshold] = useState('2');

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const apply = (s: Settings) => {
    setShopName(s.shopName);
    setTagline(s.tagline);
    setContactPhone(s.contactPhone);
    setWhatsappNumber(s.whatsappNumber);
    setEmail(s.email);
    setAddress(s.address);
    setLowStockThreshold(String(s.lowStockThreshold));
  };

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await api<{ settings: Settings }>('/settings');
      apply(res.settings);
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : 'Could not load settings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!shopName.trim()) return setError('Shop name is required.');
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Enter a valid email address, or leave it empty.');
    const threshold = Number(lowStockThreshold);
    if (!Number.isInteger(threshold) || threshold < 0 || threshold > 50) {
      return setError('Low-stock threshold must be a whole number between 0 and 50.');
    }

    setSaving(true);
    try {
      const res = await api<{ settings: Settings }>('/settings', {
        method: 'PUT',
        body: {
          shopName: shopName.trim(),
          tagline: tagline.trim(),
          contactPhone: contactPhone.trim(),
          whatsappNumber: whatsappNumber.trim(),
          address: address.trim(),
          email: email.trim(),
          lowStockThreshold: threshold,
        },
      });
      apply(res.settings);
      toast.success('Settings saved.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save settings. Please try again.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoader label="Loading settings…" />;

  if (loadError) {
    return (
      <div>
        <h1 className="page-title">Settings</h1>
        <div className="mt-6">
          <ErrorState message={loadError} onRetry={() => void load()} />
        </div>
      </div>
    );
  }

  return (
    <div>
      <div>
        <h1 className="page-title">Settings</h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Your shop information, WhatsApp number and stock rules. These details appear on the customer website.
        </p>
      </div>

      <form onSubmit={onSubmit} className="mt-6 space-y-5" noValidate>
        {error && <FormError message={error} />}

        {/* Shop details */}
        <section className="card p-4 sm:p-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-none bg-brand-50 text-brand-600 ring-1 ring-brand-100">
              <Building2 size={17} />
            </span>
            <div>
              <h2 className="text-[15px] font-bold text-ink">Shop details</h2>
              <p className="text-xs text-slate-500">Shown on the home page, contact page and footer.</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="set-shop" className="label">
                Shop name <span className="text-rose-500">*</span>
              </label>
              <input id="set-shop" type="text" value={shopName} onChange={(e) => setShopName(e.target.value)} className="input" maxLength={100} />
            </div>
            <div>
              <label htmlFor="set-tagline" className="label">
                Tagline
              </label>
              <input
                id="set-tagline"
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="e.g. Handpicked sarees, woven with love"
                className="input"
                maxLength={120}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="set-address" className="label">
                Shop address
              </label>
              <textarea
                id="set-address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Shop number, street, area, city, state, PIN code"
                className="input min-h-[84px] resize-y"
                maxLength={300}
              />
            </div>
            <div>
              <label htmlFor="set-email" className="label">
                Email <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input id="set-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="shop@example.com" className="input" maxLength={120} />
            </div>
          </div>
        </section>

        {/* Contact */}
        <section className="card p-4 sm:p-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-none bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
              <MessageCircle size={17} />
            </span>
            <div>
              <h2 className="text-[15px] font-bold text-ink">Contact & WhatsApp</h2>
              <p className="text-xs text-slate-500">Customer enquiries open WhatsApp with this number.</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="set-phone" className="label">
                Shop phone number
              </label>
              <input
                id="set-phone"
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="e.g. +91 98765 43210"
                className="input"
                maxLength={20}
              />
              <p className="hint">Used for the “Call shop” button.</p>
            </div>
            <div>
              <label htmlFor="set-wa" className="label">
                WhatsApp number
              </label>
              <input
                id="set-wa"
                type="tel"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="e.g. 919876543210"
                className="input"
                maxLength={20}
              />
              <p className="hint">Include the country code (91 for India). Digits, spaces and “+” are fine.</p>
            </div>
          </div>

          {whatsappNumber.trim() && whatsappNumber.replace(/\D/g, '').length < 10 && (
            <Alert tone="warning" className="mt-3">
              This WhatsApp number looks short. Include the country code, for example 91 followed by the 10-digit number.
            </Alert>
          )}
        </section>

        {/* Inventory */}
        <section className="card p-4 sm:p-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-none bg-brand-50 text-brand-600 ring-1 ring-brand-100">
              <Store size={17} />
            </span>
            <div>
              <h2 className="text-[15px] font-bold text-ink">Inventory & business</h2>
              <p className="text-xs text-slate-500">Rules used across inventory, dashboard and reports.</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="set-threshold" className="label">
                Low-stock threshold (pieces)
              </label>
              <input
                id="set-threshold"
                type="number"
                inputMode="numeric"
                min={0}
                max={50}
                step={1}
                value={lowStockThreshold}
                onChange={(e) => setLowStockThreshold(e.target.value)}
                className="input"
              />
              <p className="hint">
                0 pieces = out of stock. 1–{lowStockThreshold || 0} pieces = low stock. More than {lowStockThreshold || 0} =
                available. Default is 2.
              </p>
            </div>
            <div>
              <label htmlFor="set-currency" className="label">
                Currency
              </label>
              <div className="relative">
                <Coins size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input id="set-currency" type="text" value="Indian Rupee (₹ INR)" className="input cursor-not-allowed bg-slate-50 pl-10 text-slate-500" disabled readOnly />
              </div>
              <p className="hint">All prices and reports use Indian Rupees. Simple pricing without GST accounting.</p>
            </div>
          </div>
        </section>

        <div className="flex justify-end">
          <button type="submit" className="btn-primary btn-lg w-full sm:w-auto sm:min-w-[200px]" disabled={saving}>
            {saving ? <Spinner size={18} /> : <Save size={18} />}
            Save settings
          </button>
        </div>
      </form>
    </div>
  );
}
