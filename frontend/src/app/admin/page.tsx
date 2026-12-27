'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Boxes,
  Clock3,
  IndianRupee,
  Package,
  PackagePlus,
  ReceiptIndianRupee,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '@/lib/api';
import { CHANNEL_META, formatINR, formatNumber, formatTime, greeting } from '@/lib/format';
import type { StockStatus } from '@/lib/types';
import { useAuth } from '@/components/providers';
import { EmptyState, ErrorState, ProductImage, Skeleton, StockBadge, cn } from '@/components/ui';

interface DashboardData {
  stats: {
    totalProducts: number;
    availablePieces: number;
    soldPieces: number;
    lowStockProducts: number;
    outOfStockProducts: number;
    todayRevenue: number;
    todayTransactions: number;
    monthRevenue: number;
    monthTransactions: number;
  };
  threshold: number;
  chart: { date: string; label: string; revenue: number; transactions: number }[];
  recentSales: {
    id: string;
    saleNumber: string;
    customerName: string | null;
    channel: string;
    totalAmount: number;
    createdAt: string;
    itemCount: number;
    firstItem: string | null;
    paymentMethod: string | null;
  }[];
  lowStock: {
    productId: string;
    variantId: string;
    name: string;
    colour: string;
    sku: string;
    quantity: number;
    image: string | null;
    stockStatus: StockStatus;
  }[];
  recentProducts: {
    id: string;
    name: string;
    fabric: string;
    colour: string;
    colours: number;
    price: number;
    stock: number;
    image: string | null;
    published: boolean;
    createdAt: string;
  }[];
}

const QUICK_ACTIONS = [
  { href: '/admin/inventory/new', label: 'Add new saree', icon: PackagePlus },
  { href: '/admin/sales/new', label: 'Record a sale', icon: ShoppingCart },
  { href: '/admin/inventory', label: 'View inventory', icon: Package },
  { href: '/admin/sales', label: 'Sales history', icon: ReceiptIndianRupee },
  { href: '/admin/reports', label: 'View reports', icon: BarChart3 },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api<DashboardData>('/reports/dashboard');
      setData(res);
    } catch (err) {
      setError((err as Error).message || 'Could not load the dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const firstName = user?.name.split(' ')[0] ?? '';
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

  if (error && !data) {
    return (
      <div>
        <h1 className="page-title">Dashboard</h1>
        <div className="mt-6">
          <ErrorState message={error} onRetry={() => void load()} />
        </div>
      </div>
    );
  }

  const stats = data?.stats;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-brand-500">{today}</p>
          <h1 className="page-title mt-1">
            {greeting()}, {firstName || 'there'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">Here is how your shop is doing today.</p>
        </div>
        <div className="flex gap-2.5">
          <Link href="/admin/sales/new" className="btn-secondary flex-1 sm:flex-none">
            <ShoppingCart size={17} /> Record sale
          </Link>
          <Link href="/admin/inventory/new" className="btn-primary flex-1 sm:flex-none">
            <PackagePlus size={17} /> Add saree
          </Link>
        </div>
      </div>

      {/* Primary stats */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {loading && !data ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[118px] rounded-2xl" />)
        ) : stats ? (
          <>
            <div className="relative col-span-2 overflow-hidden rounded-2xl bg-gradient-to-br from-brand-700 via-brand-700 to-brand-500 p-5 text-white shadow-lift sm:col-span-2 lg:col-span-1">
              <div className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/10 blur-2xl" />
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-brand-100">Today&apos;s revenue</p>
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/15">
                  <IndianRupee size={15} />
                </span>
              </div>
              <p className="mt-3 text-[28px] font-bold leading-none tracking-tight">{formatINR(stats.todayRevenue)}</p>
              <p className="mt-2 text-xs text-brand-100/90">
                {stats.todayTransactions} sale{stats.todayTransactions === 1 ? '' : 's'} today
              </p>
            </div>
            <StatCard
              icon={Wallet}
              label="This month"
              value={formatINR(stats.monthRevenue)}
              hint={`${stats.monthTransactions} sale${stats.monthTransactions === 1 ? '' : 's'}`}
            />
            <StatCard
              icon={Boxes}
              label="Available pieces"
              value={formatNumber(stats.availablePieces)}
              hint={`${stats.totalProducts} saree design${stats.totalProducts === 1 ? '' : 's'}`}
            />
            <StatCard
              icon={ShoppingBag}
              label="Sold pieces"
              value={formatNumber(stats.soldPieces)}
              hint="All time"
            />
          </>
        ) : null}
      </div>

      {/* Secondary stats */}
      {stats && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <SmallStat icon={Package} label="Total products" value={formatNumber(stats.totalProducts)} tone="brand" />
          <SmallStat icon={TrendingUp} label="Today's sales" value={formatNumber(stats.todayTransactions)} tone="slate" />
          <SmallStat
            icon={AlertTriangle}
            label="Low stock"
            value={formatNumber(stats.lowStockProducts)}
            tone={stats.lowStockProducts > 0 ? 'amber' : 'slate'}
          />
          <SmallStat
            icon={Clock3}
            label="Out of stock"
            value={formatNumber(stats.outOfStockProducts)}
            tone={stats.outOfStockProducts > 0 ? 'rose' : 'slate'}
          />
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Revenue chart */}
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-ink">Sales overview</h2>
              <p className="mt-0.5 text-xs text-slate-500">Revenue over the last 7 days</p>
            </div>
            <Link href="/admin/reports" className="btn-ghost btn-sm">
              Reports <ArrowRight size={14} />
            </Link>
          </div>
          <div className="mt-4 h-[220px] w-full">
            {loading && !data ? (
              <Skeleton className="h-full w-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data?.chart ?? []} margin={{ top: 8, right: 6, left: -14, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dashRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#294A68" stopOpacity={0.32} />
                      <stop offset="100%" stopColor="#294A68" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E6F0F8" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#64748b' }} dy={6} />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    tickFormatter={(v: number) => (v >= 1000 ? `₹${Math.round(v / 1000)}k` : `₹${v}`)}
                    width={52}
                  />
                  <Tooltip
                    formatter={(value) => [formatINR(Number(value)), 'Revenue']}
                    contentStyle={{ borderRadius: 12, border: '1px solid #E6F0F8', boxShadow: '0 12px 32px -16px rgba(16,42,67,0.3)', fontSize: 12 }}
                    labelStyle={{ color: '#294A68', fontWeight: 700, marginBottom: 2 }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#294A68" strokeWidth={2.5} fill="url(#dashRevenue)" dot={false} activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff', fill: '#294A68' }} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Quick actions */}
        <div className="card p-5">
          <h2 className="text-base font-bold text-ink">Quick actions</h2>
          <p className="mt-0.5 text-xs text-slate-500">Jump straight to daily tasks</p>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {QUICK_ACTIONS.map((a, i) => (
              <Link
                key={a.href}
                href={a.href}
                className={cn(
                  'flex min-h-[84px] flex-col justify-between rounded-xl border p-3 text-left transition',
                  i === 0
                    ? 'border-brand-700 bg-brand-700 text-white hover:bg-brand-800'
                    : 'border-slate-100 bg-brand-50/60 text-brand-800 hover:border-brand-200 hover:bg-brand-50',
                )}
              >
                <a.icon size={19} className={i === 0 ? 'text-brand-100' : 'text-brand-600'} />
                <span className="text-[13px] font-bold leading-snug">{a.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Recent sales */}
        <div className="card p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-ink">Recent sales</h2>
              <p className="mt-0.5 text-xs text-slate-500">Latest transactions</p>
            </div>
            <Link href="/admin/sales" className="btn-ghost btn-sm">
              View all <ArrowRight size={14} />
            </Link>
          </div>

          <div className="mt-3">
            {loading && !data ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-14" />
                ))}
              </div>
            ) : data && data.recentSales.length > 0 ? (
              <ul className="divide-y divide-slate-100">
                {data.recentSales.map((sale) => (
                  <li key={sale.id}>
                    <Link href={`/admin/sales/${sale.id}`} className="flex items-center gap-3 py-3 transition hover:bg-brand-50/50 sm:px-2 sm:rounded-xl">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                        <ReceiptIndianRupee size={17} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink">
                          {sale.saleNumber}
                          <span className="ml-2 font-normal text-slate-500">
                            {sale.customerName || 'Walk-in'}
                          </span>
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {formatTime(sale.createdAt)} · {sale.itemCount} piece{sale.itemCount === 1 ? '' : 's'}
                          {sale.firstItem ? ` · ${sale.firstItem}` : ''}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-bold text-brand-800">{formatINR(sale.totalAmount)}</p>
                        <span className={cn('badge mt-1 !px-2 !py-0.5 !text-[10px]', CHANNEL_META[sale.channel]?.cls)}>
                          {CHANNEL_META[sale.channel]?.label ?? sale.channel}
                        </span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={ReceiptIndianRupee}
                title="No sales recorded yet"
                description="Record your first sale and it will appear here."
                action={
                  <Link href="/admin/sales/new" className="btn-primary btn-sm">
                    Record a sale
                  </Link>
                }
                className="!py-8"
              />
            )}
          </div>
        </div>

        {/* Low stock */}
        <div className="card p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-ink">Low-stock alerts</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {data ? `${data.threshold} piece${data.threshold === 1 ? '' : 's'} or fewer counts as low stock` : 'Stock running low'}
              </p>
            </div>
            <Link href="/admin/stock" className="btn-ghost btn-sm">
              Manage stock <ArrowRight size={14} />
            </Link>
          </div>

          <div className="mt-3">
            {loading && !data ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-14" />
                ))}
              </div>
            ) : data && data.lowStock.length > 0 ? (
              <ul className="divide-y divide-slate-100">
                {data.lowStock.map((item) => (
                  <li key={item.variantId} className="flex items-center gap-3 py-3">
                    <ProductImage src={item.image} alt={item.name} className="h-12 w-10 shrink-0 rounded-lg" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{item.name}</p>
                      <p className="truncate text-xs text-slate-500">
                        {item.colour} · {item.sku}
                      </p>
                    </div>
                    <StockBadge status={item.stockStatus} quantity={item.quantity} />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={Boxes}
                title="Stock levels look healthy"
                description="No sarees are low or out of stock right now."
                className="!py-8"
              />
            )}
          </div>
        </div>
      </div>

      {/* Recently added */}
      <div className="card p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-ink">Recently added sarees</h2>
            <p className="mt-0.5 text-xs text-slate-500">Newest designs in your inventory</p>
          </div>
          <Link href="/admin/inventory" className="btn-ghost btn-sm">
            Inventory <ArrowRight size={14} />
          </Link>
        </div>

        {loading && !data ? (
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i}>
                <Skeleton className="aspect-[3/4] w-full rounded-xl" />
                <Skeleton className="mt-2 h-4 w-3/4" />
                <Skeleton className="mt-1.5 h-3 w-1/2" />
              </div>
            ))}
          </div>
        ) : data && data.recentProducts.length > 0 ? (
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {data.recentProducts.map((p) => (
              <Link key={p.id} href={`/admin/inventory/${p.id}`} className="group block">
                <div className="relative overflow-hidden rounded-xl bg-brand-50 ring-1 ring-brand-100/70">
                  <ProductImage src={p.image} alt={p.name} className="aspect-[3/4] w-full" imgClassName="transition-transform duration-500 group-hover:scale-105" />
                  {!p.published && <span className="badge absolute left-2 top-2 bg-white/95 text-slate-600 shadow-sm">Draft</span>}
                </div>
                <p className="mt-2 line-clamp-1 text-sm font-semibold text-ink">{p.name}</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {p.colours > 1 ? `${p.colours} colours · ` : ''}
                  {formatINR(p.price)}
                </p>
                <p className={cn('mt-0.5 text-xs font-semibold', p.stock === 0 ? 'text-rose-600' : p.stock <= (data.threshold) ? 'text-amber-600' : 'text-emerald-600')}>
                  {p.stock === 0 ? 'Out of stock' : `${p.stock} in stock`}
                </p>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={PackagePlus}
            title="No sarees added yet"
            description="Add your first saree to start tracking stock and sales."
            action={
              <Link href="/admin/inventory/new" className="btn-primary btn-sm">
                Add new saree
              </Link>
            }
            className="!py-8"
          />
        )}
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof Wallet;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="card p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-slate-500">{label}</p>
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
          <Icon size={15} />
        </span>
      </div>
      <p className="mt-2.5 text-[22px] font-bold leading-none tracking-tight text-ink sm:text-[26px]">{value}</p>
      {hint && <p className="mt-2 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

function SmallStat({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof Package;
  label: string;
  value: string;
  tone: 'slate' | 'brand' | 'amber' | 'rose';
}) {
  const tones = {
    slate: 'bg-slate-100 text-slate-600',
    brand: 'bg-brand-100 text-brand-700',
    amber: 'bg-amber-100 text-amber-700',
    rose: 'bg-rose-100 text-rose-600',
  };
  return (
    <div className="card flex items-center gap-3 p-3.5 sm:p-4">
      <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-xl', tones[tone])}>
        <Icon size={18} />
      </span>
      <div className="min-w-0">
        <p className="truncate text-[11px] font-semibold text-slate-500">{label}</p>
        <p className="text-lg font-bold leading-tight text-ink">{value}</p>
      </div>
    </div>
  );
}
