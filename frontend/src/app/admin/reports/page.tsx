'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Boxes,
  IndianRupee,
  ReceiptIndianRupee,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api, qs } from '@/lib/api';
import { formatINR, formatNumber, MOVEMENT_META, PAYMENT_META } from '@/lib/format';
import type { MovementType, PaymentMethod } from '@/lib/types';
import { Alert, ErrorState, Skeleton, cn } from '@/components/ui';

interface Summary {
  revenue: number;
  transactions: number;
  avgTransaction: number;
  piecesSold: number;
  cogs: number;
  profit: number;
  marginPct: number;
  itemsMissingCost: number;
  piecesMissingCost: number;
  revenueMissingCost: number;
  costComplete: boolean;
}

interface Trends {
  granularity: 'day' | 'week' | 'month';
  points: { date: string; label: string; revenue: number; transactions: number }[];
}

interface TopProducts {
  items: { variantId: string; productId: string | null; name: string; sku: string; colour: string; quantitySold: number; revenue: number }[];
}

interface PaymentsData {
  total: number;
  items: { method: PaymentMethod; amount: number; count: number; percent: number }[];
}

interface ProfitData {
  revenue: number;
  cogs: number;
  profit: number;
  marginPct: number;
  itemsMissingCost: number;
  piecesMissingCost: number;
  revenueMissingCost: number;
  costComplete: boolean;
  topProducts: {
    variantId: string;
    name: string;
    sku: string;
    colour: string;
    quantity: number;
    revenue: number;
    cogs: number;
    incomplete: boolean;
    profit: number | null;
    marginPct: number | null;
  }[];
}

interface StockData {
  summary: { type: MovementType; quantity: number; count: number }[];
}

interface ReportData {
  summary: Summary;
  trends: Trends;
  top: TopProducts;
  payments: PaymentsData;
  profit: ProfitData;
  stock: StockData;
}

const PERIODS = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'last7', label: 'Last 7 days' },
  { value: 'thisMonth', label: 'This month' },
  { value: 'lastMonth', label: 'Last month' },
  { value: 'last12', label: 'Last 12 months' },
  { value: 'custom', label: 'Custom' },
];

const GRANULARITIES = [
  { value: 'auto', label: 'Auto' },
  { value: 'day', label: 'Daily' },
  { value: 'week', label: 'Weekly' },
  { value: 'month', label: 'Monthly' },
];

const STOCK_TILES: { type: MovementType; label: string; hint: string }[] = [
  { type: 'OPENING', label: 'Opening stock', hint: 'First count when added' },
  { type: 'ADDITION', label: 'Stock added', hint: 'New pieces received' },
  { type: 'REMOVAL', label: 'Stock removed', hint: 'Damaged or returned' },
  { type: 'SALE', label: 'Pieces sold', hint: 'From recorded sales' },
  { type: 'ADJUSTMENT', label: 'Adjustments', hint: 'Corrections after a count' },
];

const tooltipStyle = {
  borderRadius: 12,
  border: '1px solid #E6F0F8',
  boxShadow: '0 12px 32px -16px rgba(16,42,67,0.3)',
  fontSize: 12,
};

export default function ReportsPage() {
  const [preset, setPreset] = useState('thisMonth');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [granularity, setGranularity] = useState('auto');

  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const dateQuery = useMemo(() => {
    if (preset === 'custom') return { from: from || undefined, to: to || undefined };
    return { preset };
  }, [preset, from, to]);

  const load = useCallback(
    (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      const base = qs(dateQuery);
      const trendQ = qs({ ...dateQuery, granularity });
      return Promise.all([
        api<Summary>(`/reports/summary${base}`, { signal }),
        api<Trends>(`/reports/trends${trendQ}`, { signal }),
        api<TopProducts>(`/reports/top-products${base}`, { signal }),
        api<PaymentsData>(`/reports/payments${base}`, { signal }),
        api<ProfitData>(`/reports/profit${base}`, { signal }),
        api<StockData>(`/reports/stock-movements${base}`, { signal }),
      ])
        .then(([summary, trends, top, payments, profit, stock]) => {
          if (!signal?.aborted) setData({ summary, trends, top, payments, profit, stock });
        })
        .catch((err: Error) => {
          if (err.name !== 'AbortError') setError(err.message || 'Could not load reports.');
        })
        .finally(() => {
          if (!signal?.aborted) setLoading(false);
        });
    },
    [dateQuery, granularity],
  );

  useEffect(() => {
    const ctrl = new AbortController();
    void load(ctrl.signal);
    return () => ctrl.abort();
  }, [load]);

  const paymentData = useMemo(
    () => (data ? data.payments.items.filter((i) => i.amount > 0) : []),
    [data],
  );
  const maxSold = useMemo(
    () => (data ? Math.max(1, ...data.top.items.map((i) => i.quantitySold)) : 1),
    [data],
  );
  const hasSales = Boolean(data && data.summary.transactions > 0);

  return (
    <div>
      <div>
        <h1 className="page-title">Reports</h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Real numbers from your sales and stock records. Only the shop owner can see this page.
        </p>
      </div>

      {/* Period selector */}
      <div className="mt-5 space-y-3">
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => setPreset(p.value)}
              className={cn('chip shrink-0', preset === p.value ? 'chip-active' : 'chip-idle')}
            >
              {p.label}
            </button>
          ))}
        </div>
        {preset === 'custom' && (
          <div className="grid grid-cols-2 gap-2.5 sm:max-w-md">
            <div>
              <label htmlFor="r-from" className="label">
                From
              </label>
              <input id="r-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="input" />
            </div>
            <div>
              <label htmlFor="r-to" className="label">
                To
              </label>
              <input id="r-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="input" />
            </div>
          </div>
        )}
      </div>

      {error && !data ? (
        <div className="mt-6">
          <ErrorState message={error} onRetry={() => void load()} />
        </div>
      ) : !data ? (
        <div className="mt-6 space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-[112px] rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-[300px] rounded-2xl" />
        </div>
      ) : (
        <div className={cn('mt-6 space-y-5', loading && 'opacity-70 transition-opacity')}>
          {/* Overview */}
          <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <div className="relative col-span-2 overflow-hidden rounded-2xl bg-gradient-to-br from-brand-700 via-brand-700 to-brand-500 p-5 text-white shadow-lift lg:col-span-1">
              <div className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/10 blur-2xl" />
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-brand-100">Total revenue</p>
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/15">
                  <IndianRupee size={15} />
                </span>
              </div>
              <p className="mt-3 text-[28px] font-bold leading-none tracking-tight">{formatINR(data.summary.revenue)}</p>
              <p className="mt-2 text-xs text-brand-100/90">
                {data.summary.transactions} transaction{data.summary.transactions === 1 ? '' : 's'}
              </p>
            </div>

            <ReportStat
              icon={ReceiptIndianRupee}
              label="Transactions"
              value={formatNumber(data.summary.transactions)}
              hint="Recorded sales"
            />
            <ReportStat
              icon={TrendingUp}
              label="Average sale value"
              value={formatINR(data.summary.avgTransaction)}
              hint="Revenue ÷ transactions"
            />
            <ReportStat
              icon={ShoppingBag}
              label="Pieces sold"
              value={formatNumber(data.summary.piecesSold)}
              hint="Total saree pieces"
            />
          </section>

          {/* Profit */}
          <section className="card p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-ink">Profit summary</h2>
                <p className="mt-0.5 text-xs text-slate-500">Profit = selling price − purchase price, for each sold piece</p>
              </div>
              <span
                className={cn(
                  'badge',
                  data.profit.marginPct >= 0
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border border-rose-200',
                )}
              >
                Margin {data.profit.marginPct}%
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-brand-50 p-4 ring-1 ring-brand-100">
                <p className="text-[11px] font-bold uppercase tracking-wider text-brand-500">Gross profit</p>
                <p className={cn('mt-1.5 text-2xl font-bold leading-none', data.profit.profit >= 0 ? 'text-brand-900' : 'text-rose-600')}>
                  {formatINR(data.profit.profit)}
                </p>
                {!data.profit.costComplete && (
                  <p className="mt-1.5 text-[11px] font-medium text-amber-700">Partial — see note below</p>
                )}
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Revenue</p>
                <p className="mt-1.5 text-2xl font-bold leading-none text-ink">{formatINR(data.profit.revenue)}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Cost of goods sold</p>
                <p className="mt-1.5 text-2xl font-bold leading-none text-ink">{formatINR(data.profit.cogs)}</p>
              </div>
            </div>

            {!data.profit.costComplete && (
              <Alert tone="warning" className="mt-4">
                <strong className="font-semibold">Incomplete cost information.</strong>{' '}
                {data.profit.itemsMissingCost} sold item{data.profit.itemsMissingCost === 1 ? '' : 's'} ({data.profit.piecesMissingCost}{' '}
                piece{data.profit.piecesMissingCost === 1 ? '' : 's'}, {formatINR(data.profit.revenueMissingCost)} revenue) have no
                purchase price. Profit is calculated only from items with a known cost. Missing costs are not treated as zero.
                Add the purchase price on those sarees to see the full profit.
              </Alert>
            )}

            {data.profit.topProducts.length > 0 && (
              <div className="mt-5">
                <h3 className="text-sm font-bold text-ink">Most profitable sarees</h3>
                <ul className="mt-2.5 divide-y divide-slate-100">
                  {data.profit.topProducts.map((p) => (
                    <li key={p.variantId} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">
                          {p.name} <span className="font-normal text-slate-500">· {p.colour}</span>
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {p.sku} · {p.quantity} sold · revenue {formatINR(p.revenue)}
                        </p>
                      </div>
                      <div className="text-right">
                        {p.incomplete ? (
                          <span className="badge bg-amber-50 text-amber-800 border border-amber-200">
                            <AlertTriangle size={11} /> Cost incomplete
                          </span>
                        ) : (
                          <p className={cn('text-sm font-bold', (p.profit ?? 0) < 0 ? 'text-rose-600' : 'text-emerald-700')}>
                            {formatINR(p.profit)} {p.marginPct !== null && <span className="font-medium text-slate-400">· {p.marginPct}%</span>}
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* Trend */}
          <section className="card p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-ink">Sales trend</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {data.trends.granularity === 'day' ? 'Day by day' : data.trends.granularity === 'week' ? 'Week by week' : 'Month by month'} revenue
                  {!hasSales ? ' · no sales in this period' : ''}
                </p>
              </div>
              <div className="flex items-center rounded-xl border border-slate-200 bg-white p-1">
                {GRANULARITIES.map((g) => (
                  <button
                    key={g.value}
                    type="button"
                    onClick={() => setGranularity(g.value)}
                    className={cn(
                      'min-h-[34px] rounded-lg px-3 text-xs font-semibold transition',
                      granularity === g.value ? 'bg-brand-700 text-white' : 'text-slate-500 hover:bg-slate-100',
                    )}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.trends.points} margin={{ top: 8, right: 6, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="reportRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#294A68" stopOpacity={0.32} />
                      <stop offset="100%" stopColor="#294A68" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E6F0F8" />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    dy={6}
                    interval="preserveStartEnd"
                    minTickGap={18}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    tickFormatter={(v: number) => (v >= 1000 ? `₹${Math.round(v / 1000)}k` : `₹${v}`)}
                    width={52}
                  />
                  <Tooltip
                    formatter={(value, name) => [name === 'revenue' ? formatINR(Number(value)) : formatNumber(Number(value)), name === 'revenue' ? 'Revenue' : 'Sales']}
                    contentStyle={tooltipStyle}
                    labelStyle={{ color: '#294A68', fontWeight: 700, marginBottom: 2 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#294A68"
                    strokeWidth={2.5}
                    fill="url(#reportRevenue)"
                    dot={false}
                    activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff', fill: '#294A68' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Best sellers */}
            <section className="card p-4 sm:p-5">
              <h2 className="text-base font-bold text-ink">Best-selling sarees</h2>
              <p className="mt-0.5 text-xs text-slate-500">Top 10 colour variants by pieces sold</p>

              {data.top.items.length === 0 ? (
                <p className="mt-6 rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                  No saree sales in this period.
                </p>
              ) : (
                <ul className="mt-4 space-y-3.5">
                  {data.top.items.map((item, index) => (
                    <li key={item.variantId}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-2.5">
                          <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-50 text-[11px] font-bold text-brand-700 ring-1 ring-brand-100">
                            {index + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-ink">{item.name}</p>
                            <p className="mt-0.5 truncate text-xs text-slate-500">
                              {item.colour} · {item.sku}
                            </p>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-sm font-bold text-ink">
                            {item.quantitySold} sold
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">{formatINR(item.revenue)}</p>
                        </div>
                      </div>
                      <div className="mt-2 ml-[34px] h-1.5 overflow-hidden rounded-full bg-brand-50">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand-400"
                          style={{ width: `${Math.max(4, Math.round((item.quantitySold / maxSold) * 100))}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Payments */}
            <section className="card p-4 sm:p-5">
              <h2 className="text-base font-bold text-ink">Payment breakdown</h2>
              <p className="mt-0.5 text-xs text-slate-500">How customers paid in this period</p>

              <div className="mt-3 grid grid-cols-1 items-center gap-4 sm:grid-cols-[200px_1fr]">
                <div className="relative mx-auto h-[200px] w-[200px]">
                  {paymentData.length > 0 ? (
                    <>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={paymentData}
                            dataKey="amount"
                            nameKey="method"
                            innerRadius={62}
                            outerRadius={86}
                            paddingAngle={3}
                            strokeWidth={0}
                          >
                            {paymentData.map((entry) => (
                              <Cell key={entry.method} fill={PAYMENT_META[entry.method].color} />
                            ))}
                          </Pie>
                          <Tooltip
                            formatter={(value, name) => [formatINR(Number(value)), PAYMENT_META[name as PaymentMethod]?.label ?? String(name)]}
                            contentStyle={tooltipStyle}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Collected</span>
                        <span className="mt-0.5 text-lg font-bold text-ink">{formatINR(data.payments.total)}</span>
                      </div>
                    </>
                  ) : (
                    <div className="grid h-full place-items-center rounded-full border-[14px] border-brand-50 text-center">
                      <span className="px-6 text-xs text-slate-400">No payments in this period</span>
                    </div>
                  )}
                </div>

                <ul className="space-y-2.5">
                  {data.payments.items.map((p) => (
                    <li key={p.method} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3.5 py-2.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: PAYMENT_META[p.method].color }} />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink">{PAYMENT_META[p.method].label}</p>
                          <p className="text-[11px] text-slate-500">
                            {p.count} payment{p.count === 1 ? '' : 's'} · {p.percent}%
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 text-sm font-bold text-brand-800">{formatINR(p.amount)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </div>

          {/* Stock movements */}
          <section className="card p-4 sm:p-5">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                <Boxes size={17} />
              </span>
              <div>
                <h2 className="text-base font-bold text-ink">Stock movement summary</h2>
                <p className="mt-0.5 text-xs text-slate-500">Pieces moved in this period, by movement type</p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {STOCK_TILES.map((tile) => {
                const row = data.stock.summary.find((s) => s.type === tile.type);
                const qty = row?.quantity ?? 0;
                const count = row?.count ?? 0;
                return (
                  <div key={tile.type} className="rounded-2xl border border-slate-100 bg-white p-3.5">
                    <span className={cn('badge', MOVEMENT_META[tile.type].cls)}>{tile.label}</span>
                    <p className="mt-2.5 text-2xl font-bold leading-none text-ink">
                      {qty > 0 ? '+' : ''}
                      {qty}
                    </p>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                      {count} entr{count === 1 ? 'y' : 'ies'} · {tile.hint}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function ReportStat({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof IndianRupee;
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
