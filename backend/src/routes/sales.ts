import { Router } from 'express';
import { z } from 'zod';
import { Prisma, SalesChannel } from '@prisma/client';
import { prisma } from '../db';
import { ApiError, asyncHandler, parsePagination } from '../lib/http';
import { requireAuth, requireRole } from '../lib/auth';
import { lockVariant, round2, sellUnits } from '../lib/inventory';
import { generateSaleNumber } from '../lib/sku';
import { canSeeCost, num, numOrNull } from '../lib/serialize';
import { resolveRange } from '../lib/dates';

const router = Router();
router.use(requireAuth, requireRole('OWNER', 'SALES_STAFF'));

const saleSchema = z.object({
  customerName: z.string().trim().max(100).optional().nullable(),
  customerPhone: z
    .string()
    .trim()
    .max(20)
    .regex(/^[0-9+\-\s]*$/, 'Enter a valid phone number.')
    .optional()
    .nullable(),
  channel: z.enum(['STORE', 'WHATSAPP']).default('STORE'),
  notes: z.string().trim().max(500).optional().nullable(),
  requestId: z.string().min(8).max(64).optional(),
  items: z
    .array(
      z.object({
        variantId: z.string().min(1),
        quantity: z.number().int('Quantity must be a whole number.').min(1, 'Quantity must be at least 1.').max(1000),
        unitPrice: z.number().min(0, 'Price cannot be negative.').max(10000000).optional(),
      }),
    )
    .min(1, 'Add at least one saree to the sale.'),
  payments: z
    .array(
      z.object({
        method: z.enum(['CASH', 'UPI', 'CARD', 'OTHER']),
        amount: z.number().min(0, 'Payment cannot be negative.').max(10000000),
        reference: z.string().trim().max(120).optional().nullable(),
      }),
    )
    .min(1, 'Add at least one payment.'),
});

const saleInclude = {
  items: { orderBy: { id: 'asc' as const } },
  payments: { orderBy: { id: 'asc' as const } },
  createdBy: { select: { name: true } },
};

type SaleWithRelations = Prisma.SaleGetPayload<{ include: typeof saleInclude }>;

function serializeSale(sale: SaleWithRelations, role: string) {
  return {
    id: sale.id,
    saleNumber: sale.saleNumber,
    customerName: sale.customerName,
    customerPhone: sale.customerPhone,
    channel: sale.channel,
    totalAmount: num(sale.totalAmount),
    notes: sale.notes,
    createdAt: sale.createdAt,
    createdBy: sale.createdBy?.name ?? null,
    items: sale.items.map((i) => ({
      id: i.id,
      variantId: i.variantId,
      productId: i.productId,
      productName: i.productName,
      sku: i.sku,
      colour: i.colour,
      fabric: i.fabric,
      quantity: i.quantity,
      unitPrice: num(i.unitPrice),
      lineTotal: num(i.lineTotal),
      purchasePrice: canSeeCost(role) ? numOrNull(i.purchasePrice) : undefined,
    })),
    payments: sale.payments.map((p) => ({
      id: p.id,
      method: p.method,
      amount: num(p.amount),
      reference: p.reference,
    })),
  };
}

/** Record a sale. Stock is deducted, units are marked sold and movements are logged in one transaction. */
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const data = saleSchema.parse(req.body);
    const userId = req.user!.id;

    const variantIds = data.items.map((i) => i.variantId);
    if (new Set(variantIds).size !== variantIds.length) {
      throw new ApiError(400, 'Each saree can appear only once in a sale. Increase its quantity instead.');
    }
    if (data.payments.some((p) => p.amount <= 0)) {
      throw new ApiError(400, 'Each payment must be more than ₹0.');
    }

    // Idempotency: a repeated submit with the same requestId returns the original sale.
    if (data.requestId) {
      const existing = await prisma.sale.findUnique({ where: { requestId: data.requestId }, include: saleInclude });
      if (existing) {
        res.status(200).json({ sale: serializeSale(existing, req.user!.role), duplicate: true });
        return;
      }
    }

    try {
      const saleId = await prisma.$transaction(
        async (tx) => {
          if (data.requestId) {
            const existing = await tx.sale.findUnique({ where: { requestId: data.requestId } });
            if (existing) return existing.id;
          }

          // Lock rows in a stable order to avoid deadlocks between concurrent sales.
          const sorted = [...data.items].sort((a, b) => a.variantId.localeCompare(b.variantId));
          const lines: {
            variant: Awaited<ReturnType<typeof lockVariant>>;
            quantity: number;
            unitPrice: number;
            lineTotal: number;
          }[] = [];
          let total = 0;

          for (const item of sorted) {
            const variant = await lockVariant(tx, item.variantId);
            if (item.quantity > variant.quantity) {
              throw new ApiError(
                409,
                `Only ${variant.quantity} piece${variant.quantity === 1 ? '' : 's'} available for ${variant.product.name} (${variant.colour}).`,
              );
            }
            const unitPrice = round2(item.unitPrice ?? num(variant.sellingPrice));
            const lineTotal = round2(unitPrice * item.quantity);
            total = round2(total + lineTotal);
            lines.push({ variant, quantity: item.quantity, unitPrice, lineTotal });
          }

          if (total <= 0) throw new ApiError(400, 'The sale total must be more than ₹0.');

          const paymentTotal = round2(data.payments.reduce((sum, p) => sum + p.amount, 0));
          if (Math.abs(paymentTotal - total) > 0.009) {
            throw new ApiError(
              400,
              `Payment total (₹${paymentTotal.toFixed(2)}) must equal the sale total (₹${total.toFixed(2)}).`,
            );
          }

          const saleNumber = await generateSaleNumber(tx);
          const sale = await tx.sale.create({
            data: {
              saleNumber,
              customerName: data.customerName?.trim() || null,
              customerPhone: data.customerPhone?.trim() || null,
              channel: data.channel,
              totalAmount: total,
              notes: data.notes?.trim() || null,
              requestId: data.requestId ?? null,
              createdById: userId,
            },
          });

          for (const line of lines) {
            const v = line.variant;
            const saleItem = await tx.saleItem.create({
              data: {
                saleId: sale.id,
                variantId: v.id,
                productId: v.productId,
                productName: v.product.name,
                sku: v.sku,
                colour: v.colour,
                fabric: v.product.fabric,
                quantity: line.quantity,
                unitPrice: line.unitPrice,
                purchasePrice: v.purchasePrice ?? null,
                lineTotal: line.lineTotal,
              },
            });
            const balance = v.quantity - line.quantity;
            await tx.productVariant.update({ where: { id: v.id }, data: { quantity: balance } });
            if (v.trackingType === 'INDIVIDUAL') {
              await sellUnits(tx, v.id, line.quantity, saleItem.id);
            }
            await tx.stockMovement.create({
              data: {
                variantId: v.id,
                type: 'SALE',
                quantity: -line.quantity,
                balanceAfter: balance,
                reason: `Sold on ${saleNumber}`,
                reference: saleNumber,
                userId,
              },
            });
          }

          await tx.salePayment.createMany({
            data: data.payments.map((p) => ({
              saleId: sale.id,
              method: p.method,
              amount: round2(p.amount),
              reference: p.reference?.trim() || null,
            })),
          });

          return sale.id;
        },
        { timeout: 30000 },
      );

      const sale = await prisma.sale.findUnique({ where: { id: saleId }, include: saleInclude });
      res.status(201).json({ sale: serializeSale(sale!, req.user!.role) });
    } catch (err) {
      // A repeated submit with the same requestId returns the original sale.
      if (data.requestId && err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        const existing = await prisma.sale.findUnique({ where: { requestId: data.requestId }, include: saleInclude });
        if (existing) {
          res.status(200).json({ sale: serializeSale(existing, req.user!.role), duplicate: true });
          return;
        }
      }
      throw err;
    }
  }),
);

/** Sales history with search and filters. */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const q = req.query;
    const { page, limit, skip } = parsePagination(q, 15);
    const and: Prisma.SaleWhereInput[] = [];

    const search = String(q.search ?? '').trim();
    if (search) {
      and.push({
        OR: [
          { saleNumber: { contains: search, mode: 'insensitive' } },
          { customerName: { contains: search, mode: 'insensitive' } },
          { customerPhone: { contains: search, mode: 'insensitive' } },
          { items: { some: { sku: { contains: search, mode: 'insensitive' } } } },
        ],
      });
    }

    if (q.channel === 'STORE' || q.channel === 'WHATSAPP') {
      and.push({ channel: q.channel as SalesChannel });
    }
    if (['CASH', 'UPI', 'CARD', 'OTHER'].includes(String(q.paymentMethod ?? ''))) {
      and.push({ payments: { some: { method: String(q.paymentMethod) as 'CASH' | 'UPI' | 'CARD' | 'OTHER' } } });
    }

    if (q.preset || q.from || q.to) {
      const range = resolveRange(
        { preset: q.preset as string | undefined, from: q.from as string | undefined, to: q.to as string | undefined },
        'last7',
      );
      and.push({ createdAt: { gte: range.from, lt: range.to } });
    }

    const where: Prisma.SaleWhereInput = and.length ? { AND: and } : {};

    const [total, rows, totals] = await Promise.all([
      prisma.sale.count({ where }),
      prisma.sale.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: saleInclude,
      }),
      prisma.sale.aggregate({ where, _sum: { totalAmount: true } }),
    ]);

    res.json({
      items: rows.map((s) => serializeSale(s, req.user!.role)),
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      totalAmount: num(totals._sum.totalAmount),
    });
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const sale = await prisma.sale.findUnique({ where: { id: req.params.id }, include: saleInclude });
    if (!sale) throw new ApiError(404, 'Sale not found.');
    res.json({ sale: serializeSale(sale, req.user!.role) });
  }),
);

export default router;
