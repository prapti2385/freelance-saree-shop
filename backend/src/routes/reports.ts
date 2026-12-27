import { Router } from 'express';
import { PaymentMethod, Prisma } from '@prisma/client';
import { prisma } from '../db';
import { asyncHandler } from '../lib/http';
import { requireAuth, requireRole } from '../lib/auth';
import { getSettings, round2 } from '../lib/inventory';
import { num, stockStatus } from '../lib/serialize';
import { addDays, addMonths, resolveRange, startOfDay, startOfMonth, startOfWeek } from '../lib/dates';

const router = Router();
router.use(requireAuth, requireRole('OWNER'));

type Granularity = 'day' | 'week' | 'month';

function bucketStart(d: Date, g: Granularity): Date {
  if (g === 'day') return startOfDay(d);
  if (g === 'week') return startOfWeek(d);
  return startOfMonth(d);
}

function nextBucket(d: Date, g: Granularity): Date {
  if (g === 'day') return addDays(d, 1);
  if (g === 'week') return addDays(d, 7);
  return addMonths(d, 1);
}

function bucketLabel(d: Date, g: Granularity): string {
  if (g === 'month') return d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
  if (g === 'week') return `Wk ${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function getRange(query: Record<string, unknown>, defaultPreset = 'thisMonth') {
  return resolveRange(
    {
      preset: query.preset as string | undefined,
      from: query.from as string | undefined,
      to: query.to as string | undefined,
    },
    defaultPreset,
  );
}

/** Dashboard: live numbers from the database. */
router.get(
  '/dashboard',
  asyncHandler(async (_req, res) => {
    const settings = await getSettings();
    const threshold = settings.lowStockThreshold;
    const now = new Date();
    const todayFrom = startOfDay(now);
    const todayTo = addDays(todayFrom, 1);
    const monthFrom = startOfMonth(now);
    const monthTo = addMonths(monthFrom, 1);
    const weekFrom = addDays(todayFrom, -6);

    const [
      productsCount,
      stockAgg,
      soldAgg,
      lowStockCount,
      outOfStockCount,
      todayAgg,
      monthAgg,
      recentSales,
      lowStockRows,
      recentProducts,
      last7Sales,
    ] = await Promise.all([
      prisma.product.count({ where: { archived: false } }),
      prisma.productVariant.aggregate({ where: { product: { archived: false } }, _sum: { quantity: true } }),
      prisma.saleItem.aggregate({ _sum: { quantity: true } }),
      prisma.productVariant.count({ where: { product: { archived: false }, quantity: { gt: 0, lte: threshold } } }),
      prisma.productVariant.count({ where: { product: { archived: false }, quantity: { lte: 0 } } }),
      prisma.sale.aggregate({ where: { createdAt: { gte: todayFrom, lt: todayTo } }, _sum: { totalAmount: true }, _count: { _all: true } }),
      prisma.sale.aggregate({ where: { createdAt: { gte: monthFrom, lt: monthTo } }, _sum: { totalAmount: true }, _count: { _all: true } }),
      prisma.sale.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          items: { select: { id: true, productName: true, colour: true, quantity: true, lineTotal: true } },
          payments: { select: { method: true, amount: true } },
        },
      }),
      prisma.productVariant.findMany({
        where: { product: { archived: false }, quantity: { lte: threshold } },
        orderBy: [{ quantity: 'asc' }, { updatedAt: 'desc' }],
        take: 5,
        include: {
          product: {
            select: { id: true, name: true, images: { orderBy: { position: 'asc' }, take: 1, select: { url: true } } },
          },
        },
      }),
      prisma.product.findMany({
        where: { archived: false },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          images: { orderBy: { position: 'asc' }, take: 1, select: { url: true } },
          variants: { select: { quantity: true, sellingPrice: true, colour: true } },
        },
      }),
      prisma.sale.findMany({
        where: { createdAt: { gte: weekFrom, lt: todayTo } },
        select: { createdAt: true, totalAmount: true },
      }),
    ]);

    // 7-day revenue chart, including zero days.
    const chart = Array.from({ length: 7 }, (_, i) => {
      const day = addDays(todayFrom, i - 6);
      return {
        date: day.toISOString(),
        label: day.toLocaleDateString('en-IN', { weekday: 'short' }),
        revenue: 0,
        transactions: 0,
      };
    });
    for (const s of last7Sales) {
      const key = startOfDay(s.createdAt).getTime();
      const bucket = chart.find((c) => new Date(c.date).getTime() === key);
      if (bucket) {
        bucket.revenue = round2(bucket.revenue + num(s.totalAmount));
        bucket.transactions += 1;
      }
    }

    res.json({
      stats: {
        totalProducts: productsCount,
        availablePieces: stockAgg._sum.quantity ?? 0,
        soldPieces: soldAgg._sum.quantity ?? 0,
        lowStockProducts: lowStockCount,
        outOfStockProducts: outOfStockCount,
        todayRevenue: num(todayAgg._sum.totalAmount),
        todayTransactions: todayAgg._count._all,
        monthRevenue: num(monthAgg._sum.totalAmount),
        monthTransactions: monthAgg._count._all,
      },
      threshold,
      chart,
      recentSales: recentSales.map((s) => ({
        id: s.id,
        saleNumber: s.saleNumber,
        customerName: s.customerName,
        channel: s.channel,
        totalAmount: num(s.totalAmount),
        createdAt: s.createdAt,
        itemCount: s.items.reduce((sum, i) => sum + i.quantity, 0),
        firstItem: s.items[0]?.productName ?? null,
        paymentMethod: s.payments[0]?.method ?? null,
      })),
      lowStock: lowStockRows.map((v) => ({
        productId: v.productId,
        variantId: v.id,
        name: v.product.name,
        colour: v.colour,
        sku: v.sku,
        quantity: v.quantity,
        image: v.product.images[0]?.url ?? null,
        stockStatus: stockStatus(v.quantity, threshold),
      })),
      recentProducts: recentProducts.map((p) => ({
        id: p.id,
        name: p.name,
        fabric: p.fabric,
        colour: p.variants[0]?.colour ?? '',
        colours: p.variants.length,
        price: num(p.variants[0]?.sellingPrice ?? p.defaultSellingPrice),
        stock: p.variants.reduce((sum, v) => sum + v.quantity, 0),
        image: p.images[0]?.url ?? null,
        published: p.published,
        createdAt: p.createdAt,
      })),
    });
  }),
);

/** Sales overview for a date range. */
router.get(
  '/summary',
  asyncHandler(async (req, res) => {
    const range = getRange(req.query);
    const saleWhere = { createdAt: { gte: range.from, lt: range.to } };

    const [saleAgg, piecesAgg, costRows, missingAgg, missingCount] = await Promise.all([
      prisma.sale.aggregate({ where: saleWhere, _sum: { totalAmount: true }, _count: { _all: true } }),
      prisma.saleItem.aggregate({ where: { sale: saleWhere }, _sum: { quantity: true } }),
      prisma.$queryRaw<{ cogs: number; known_revenue: number }[]>`
        SELECT COALESCE(SUM(si."purchasePrice" * si."quantity"), 0)::float8 AS cogs,
               COALESCE(SUM(si."lineTotal"), 0)::float8 AS known_revenue
        FROM "SaleItem" si
        JOIN "Sale" s ON s."id" = si."saleId"
        WHERE si."purchasePrice" IS NOT NULL
          AND s."createdAt" >= ${range.from} AND s."createdAt" < ${range.to}
      `,
      prisma.saleItem.aggregate({
        where: { sale: saleWhere, purchasePrice: null },
        _sum: { quantity: true, lineTotal: true },
      }),
      prisma.saleItem.count({ where: { sale: saleWhere, purchasePrice: null } }),
    ]);

    const revenue = num(saleAgg._sum.totalAmount);
    const transactions = saleAgg._count._all;
    const cogs = round2(Number(costRows[0]?.cogs ?? 0));
    const profit = round2(revenue - cogs);
    const marginPct = revenue > 0 ? round2((profit / revenue) * 100) : 0;

    res.json({
      range: { from: range.from, to: range.to, preset: range.preset },
      revenue,
      transactions,
      avgTransaction: transactions > 0 ? round2(revenue / transactions) : 0,
      piecesSold: piecesAgg._sum.quantity ?? 0,
      cogs,
      profit,
      marginPct,
      itemsMissingCost: missingCount,
      piecesMissingCost: missingAgg._sum.quantity ?? 0,
      revenueMissingCost: num(missingAgg._sum.lineTotal),
      costComplete: missingCount === 0,
    });
  }),
);

/** Sales trend chart data. */
router.get(
  '/trends',
  asyncHandler(async (req, res) => {
    const range = getRange(req.query);
    const sales = await prisma.sale.findMany({
      where: { createdAt: { gte: range.from, lt: range.to } },
      select: { createdAt: true, totalAmount: true },
    });

    const days = Math.max(1, Math.round((range.to.getTime() - range.from.getTime()) / 86400000));
    const requested = String(req.query.granularity ?? 'auto');
    let granularity: Granularity;
    if (requested === 'day' || requested === 'week' || requested === 'month') granularity = requested;
    else granularity = days <= 31 ? 'day' : days <= 180 ? 'week' : 'month';

    const buckets = new Map<number, { date: Date; label: string; revenue: number; transactions: number }>();
    let cursor = bucketStart(range.from, granularity);
    let guard = 0;
    while (cursor.getTime() < range.to.getTime() && guard < 400) {
      buckets.set(cursor.getTime(), { date: cursor, label: bucketLabel(cursor, granularity), revenue: 0, transactions: 0 });
      cursor = nextBucket(cursor, granularity);
      guard += 1;
    }
    for (const sale of sales) {
      const key = bucketStart(sale.createdAt, granularity).getTime();
      const bucket = buckets.get(key);
      if (bucket) {
        bucket.revenue = round2(bucket.revenue + num(sale.totalAmount));
        bucket.transactions += 1;
      }
    }

    res.json({
      range: { from: range.from, to: range.to, preset: range.preset },
      granularity,
      points: Array.from(buckets.values()).map((b) => ({
        date: b.date.toISOString(),
        label: b.label,
        revenue: b.revenue,
        transactions: b.transactions,
      })),
    });
  }),
);

/** Best-selling sarees. */
router.get(
  '/top-products',
  asyncHandler(async (req, res) => {
    const range = getRange(req.query);
    const grouped = await prisma.saleItem.groupBy({
      by: ['variantId'],
      where: { sale: { createdAt: { gte: range.from, lt: range.to } } },
      _sum: { quantity: true, lineTotal: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: 10,
    });
    const variants = await prisma.productVariant.findMany({
      where: { id: { in: grouped.map((g) => g.variantId) } },
      select: { id: true, colour: true, sku: true, productId: true, product: { select: { name: true } } },
    });
    const map = new Map(variants.map((v) => [v.id, v]));
    const items = grouped.map((g) => {
      const v = map.get(g.variantId);
      return {
        variantId: g.variantId,
        productId: v?.productId ?? null,
        name: v?.product.name ?? 'Removed saree',
        sku: v?.sku ?? '—',
        colour: v?.colour ?? '—',
        quantitySold: g._sum.quantity ?? 0,
        revenue: num(g._sum.lineTotal),
      };
    });
    res.json({ range: { from: range.from, to: range.to, preset: range.preset }, items });
  }),
);

/** Payment method breakdown. */
router.get(
  '/payments',
  asyncHandler(async (req, res) => {
    const range = getRange(req.query);
    const grouped = await prisma.salePayment.groupBy({
      by: ['method'],
      where: { sale: { createdAt: { gte: range.from, lt: range.to } } },
      _sum: { amount: true },
      _count: { _all: true },
    });
    const total = grouped.reduce((sum, g) => sum + num(g._sum.amount), 0);
    const items = (['CASH', 'UPI', 'CARD', 'OTHER'] as PaymentMethod[]).map((method) => {
      const row = grouped.find((g) => g.method === method);
      const amount = num(row?._sum.amount);
      return {
        method,
        amount,
        count: row?._count._all ?? 0,
        percent: total > 0 ? round2((amount / total) * 100) : 0,
      };
    });
    res.json({ range: { from: range.from, to: range.to, preset: range.preset }, total: round2(total), items });
  }),
);

/** Profit report using stored purchase prices. Missing costs are flagged, never treated as zero. */
router.get(
  '/profit',
  asyncHandler(async (req, res) => {
    const range = getRange(req.query);
    const items = await prisma.saleItem.findMany({
      where: { sale: { createdAt: { gte: range.from, lt: range.to } } },
      select: {
        variantId: true,
        productId: true,
        productName: true,
        sku: true,
        colour: true,
        quantity: true,
        lineTotal: true,
        purchasePrice: true,
      },
    });

    let revenue = 0;
    let cogs = 0;
    let missingCount = 0;
    let missingPieces = 0;
    let missingRevenue = 0;
    const byVariant = new Map<
      string,
      { variantId: string; productId: string; name: string; sku: string; colour: string; quantity: number; revenue: number; cogs: number; incomplete: boolean }
    >();

    for (const item of items) {
      revenue = round2(revenue + num(item.lineTotal));
      const entry = byVariant.get(item.variantId) ?? {
        variantId: item.variantId,
        productId: item.productId,
        name: item.productName,
        sku: item.sku,
        colour: item.colour,
        quantity: 0,
        revenue: 0,
        cogs: 0,
        incomplete: false,
      };
      entry.quantity += item.quantity;
      entry.revenue = round2(entry.revenue + num(item.lineTotal));
      if (item.purchasePrice === null) {
        missingCount += 1;
        missingPieces += item.quantity;
        missingRevenue = round2(missingRevenue + num(item.lineTotal));
        entry.incomplete = true;
      } else {
        const cost = round2(num(item.purchasePrice) * item.quantity);
        cogs = round2(cogs + cost);
        entry.cogs = round2(entry.cogs + cost);
      }
      byVariant.set(item.variantId, entry);
    }

    const profit = round2(revenue - cogs);
    const topProducts = Array.from(byVariant.values())
      .map((e) => ({
        ...e,
        profit: e.incomplete ? null : round2(e.revenue - e.cogs),
        marginPct: e.incomplete || e.revenue <= 0 ? null : round2(((e.revenue - e.cogs) / e.revenue) * 100),
      }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);

    res.json({
      range: { from: range.from, to: range.to, preset: range.preset },
      revenue,
      cogs,
      profit,
      marginPct: revenue > 0 ? round2((profit / revenue) * 100) : 0,
      itemsMissingCost: missingCount,
      piecesMissingCost: missingPieces,
      revenueMissingCost: missingRevenue,
      costComplete: missingCount === 0,
      topProducts,
    });
  }),
);

/** Stock movement summary by type. */
router.get(
  '/stock-movements',
  asyncHandler(async (req, res) => {
    const range = getRange(req.query);
    const grouped = await prisma.stockMovement.groupBy({
      by: ['type'],
      where: { createdAt: { gte: range.from, lt: range.to } },
      _sum: { quantity: true },
      _count: { _all: true },
    });
    const types = ['OPENING', 'ADDITION', 'REMOVAL', 'SALE', 'ADJUSTMENT'] as const;
    const summary = types.map((type) => {
      const row = grouped.find((g) => g.type === type);
      return { type, quantity: row?._sum.quantity ?? 0, count: row?._count._all ?? 0 };
    });
    res.json({ range: { from: range.from, to: range.to, preset: range.preset }, summary });
  }),
);

export default router;
