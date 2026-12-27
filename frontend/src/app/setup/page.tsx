'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { BrandMark } from '@/components/brand';
import { useAuth, useToast } from '@/components/providers';
import { FormError, PageLoader, Spinner } from '@/components/ui';

export default function SetupPage() {
  const router = useRouter();
  const toast = useToast();
  const { refresh } = useAuth();

  const [checking, setChecking] = useState(true);
  const [keyRequired, setKeyRequired] = useState(false);

  const [shopName, setShopName] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [setupKey, setSetupKey] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    api<{ needsSetup: boolean; setupKeyRequired: boolean }>('/auth/status')
      .then((status) => {
        if (!active) return;
        if (!status.needsSetup) {
          router.replace('/login');
          return;
        }
        setKeyRequired(status.setupKeyRequired);
        setChecking(false);
      })
      .catch(() => active && setChecking(false));
    return () => {
      active = false;
    };
  }, [router]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (shopName.trim().length < 2) return setError('Please enter your shop name.');
    if (name.trim().length < 2) return setError('Please enter your name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Enter a valid email address.');
    if (password.length < 8) return setError('Password must be at least 8 characters.');
    if (password !== confirm) return setError('The two passwords do not match.');
    if (keyRequired && !setupKey.trim()) return setError('Please enter the setup key.');

    setSubmitting(true);
    try {
      await api('/auth/setup', {
        method: 'POST',
        body: {
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          password,
          shopName: shopName.trim(),
          setupKey: setupKey.trim() || undefined,
        },
      });
      toast.success('Shop set up! Welcome to SareeFlow.');
      await refresh();
      router.replace('/admin');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Setup failed. Please try again.');
      setSubmitting(false);
    }
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-brand-50">
        <PageLoader label="Checking setup…" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-brand-50 to-white px-4 py-8 sm:px-6">
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center">
        <div className="mb-6 flex items-center justify-between">
          <BrandMark />
          <Link href="/" className="btn-ghost btn-sm">
            <ArrowLeft size={15} /> Back to shop
          </Link>
        </div>

        <div className="card p-6 sm:p-8">
          <span className="section-label">First-time setup</span>
          <h1 className="mt-2 font-display text-3xl font-semibold text-ink">Create your owner account</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            This one-time setup creates the shop owner account. After this, only you can add staff and manage access.
            No one can register publicly.
          </p>

          <form onSubmit={onSubmit} className="mt-7 space-y-5" noValidate>
            {error && <FormError message={error} />}

            <div>
              <label htmlFor="shopName" className="label">
                Shop name <span className="text-rose-500">*</span>
              </label>
              <input
                id="shopName"
                type="text"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="The name shown on your website"
                className="input"
                maxLength={100}
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="name" className="label">
                  Your name <span className="text-rose-500">*</span>
                </label>
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Owner name"
                  className="input"
                  autoComplete="name"
                  required
                />
              </div>
              <div>
                <label htmlFor="phone" className="label">
                  Phone <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="input"
                  autoComplete="tel"
                />
              </div>
            </div>

            <div>
              <label htmlFor="email" className="label">
                Email address <span className="text-rose-500">*</span>
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@yourshop.com"
                className="input"
                autoComplete="email"
                required
              />
              <p className="hint">You will use this email to log in.</p>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="password" className="label">
                  Password <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="input pr-12"
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full text-slate-400 hover:bg-slate-100"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>
              <div>
                <label htmlFor="confirm" className="label">
                  Confirm password <span className="text-rose-500">*</span>
                </label>
                <input
                  id="confirm"
                  type={showPassword ? 'text' : 'password'}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Re-enter password"
                  className="input"
                  autoComplete="new-password"
                  required
                />
              </div>
            </div>

            {keyRequired && (
              <div>
                <label htmlFor="setupKey" className="label">
                  Setup key <span className="text-rose-500">*</span>
                </label>
                <input
                  id="setupKey"
                  type="password"
                  value={setupKey}
                  onChange={(e) => setSetupKey(e.target.value)}
                  placeholder="Enter the setup key from server settings"
                  className="input"
                  autoComplete="off"
                />
              </div>
            )}

            <button type="submit" className="btn-primary btn-lg w-full" disabled={submitting}>
              {submitting && <Spinner size={18} />}
              Create owner account
            </button>
          </form>
        </div>

        <p className="mt-5 text-center text-xs text-slate-500">
          Already set up?{' '}
          <Link href="/login" className="font-semibold text-brand-700 hover:underline">
            Log in here
          </Link>
        </p>
      </div>
    </div>
  );
}
