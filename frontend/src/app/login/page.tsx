'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, Suspense, useEffect, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { roleHome } from '@/lib/permissions';
import type { User } from '@/lib/types';
import { BrandMark } from '@/components/brand';
import { useAuth, useToast } from '@/components/providers';
import { FormError, PageLoader, Spinner } from '@/components/ui';

function LoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const { refresh } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const status = await api<{ needsSetup: boolean }>('/auth/status');
        if (!active) return;
        if (status.needsSetup) {
          router.replace('/setup');
          return;
        }
        try {
          const me = await api<{ user: User }>('/auth/me');
          if (active) {
            await refresh();
            router.replace(roleHome(me.user.role));
          }
        } catch {
          // Not logged in: show the login form.
        }
      } catch {
        // If status fails, still show the form.
      } finally {
        if (active) setChecking(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [router, refresh]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api<{ user: User }>('/auth/login', {
        method: 'POST',
        body: { email: email.trim(), password },
      });
      toast.success(`Welcome back, ${res.user.name.split(' ')[0]}!`);
      // Load the signed-in user into the shared auth state before entering /admin.
      await refresh();
      const next = searchParams.get('next');
      const target = next && next.startsWith('/admin') ? next : roleHome(res.user.role);
      router.replace(target);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not log you in. Please try again.');
      setSubmitting(false);
    }
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-brand-50">
        <PageLoader label="Loading login…" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 min-h-screen bg-white lg:grid-cols-[1.05fr_0.95fr]">
      {/* Brand panel */}
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-brand-700 lg:block">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-brand-400/20 blur-3xl" />
        <div className="relative flex h-full flex-col justify-between p-10 xl:p-14">
          <BrandMark light />
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-brand-300">Shop management</p>
            <h2 className="mt-4 max-w-md font-display text-4xl font-semibold leading-[1.12] text-white xl:text-[44px]">
              Every saree in your shop, organised and accounted for.
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-brand-100/90">
              Inventory, stock, daily sales, reports and your online catalogue — all in one place, made for your phone.
            </p>
          </div>
          <p className="text-xs text-brand-200/70">SareeFlow · Saree boutique software for Indian retailers</p>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex flex-col px-5 py-8 sm:px-10 lg:px-14">
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <BrandMark />
          </div>
          <Link href="/" className="btn-ghost btn-sm ml-auto">
            <ArrowLeft size={15} /> Back to shop
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <span className="section-label">Staff login</span>
          <h1 className="mt-2 font-display text-3xl font-semibold text-ink">Welcome back</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Log in to manage inventory, record sales and check your shop reports.
          </p>

          <form onSubmit={onSubmit} className="mt-8 space-y-5" noValidate>
            {error && <FormError message={error} />}

            <div>
              <label htmlFor="email" className="label">
                Email address
              </label>
              <div className="relative">
                <Mail size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input pl-10"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="label">
                Password
              </label>
              <div className="relative">
                <Lock size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Your password"
                  className="input pl-10 pr-12"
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

            <button type="submit" className="btn-primary btn-lg w-full" disabled={submitting}>
              {submitting && <Spinner size={18} />}
              Log in
            </button>
          </form>

          <p className="mt-6 text-center text-xs leading-relaxed text-slate-500">
            Staff accounts are created by the shop owner. Need an account? Ask your owner to add you under{' '}
            <span className="font-semibold">Staff</span>.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-brand-50">
          <PageLoader label="Loading login…" />
        </div>
      }
    >
      <LoginInner />
    </Suspense>
  );
}
