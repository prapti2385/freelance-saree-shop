import { Router } from 'express';
import { z } from 'zod';
import { MovementType, Prisma } from '@prisma/client';
import { prisma } from '../db';
import { ApiError, asyncHandler, parsePagination } from '../lib/http';
import { requireAuth, requireRole } from '../lib/auth';
import { addUnits, getSettings, lockVariant, retireUnits } from '../lib/inventory';
import { serializeVariant } from '../lib/serialize';
import { resolveRange } from '../lib/dates';

const router = Router();
router.use(requireAuth);

const MANAGERS = ['OWNER', 'INVENTORY_MANAGER'] as const;
const MOVEMENT_TYPES = ['OPENING', 'ADDITION', 'REMOVAL', 'SALE', 'ADJUSTMENT'];

/** Stock movement history with filters. */
router.get(
  '/movements',
  asyncHandler(async (req, res) => {
    const q = req.query;
    const { page, limit, skip } = parsePagination(q, 25);
    const and: Prisma.StockMovementWhereInput[] = [];

    if (q.variantId) and.push({ variantId: String(q.variantId) });
    if (q.productId) and.push({ variant: { productId: String(q.productId) } });
    if (q.type && MOVEMENT_TYPES.includes(String(q.type))) and.push({ type: String(q.type) as MovementType });

    const search = String(q.search ?? '').trim();
    if (search) {
      and.push({
        OR: [
          { variant: { sku: { contains: search, mode: 'insensitive' } } },
          { variant: { product: { name: { contains: search, mode: 'insensitive' } } } },
          { reason: { contains: search, mode: 'insensitive' } },
          { reference: { contains: search, mode: 'insensitive' } },
        ],
      });
    }

    if (q.preset || q.from || q.to) {
      const range = resolveRange({ preset: q.preset as string | undefined, from: q.from as string | undefined, to: q.to as string | undefined }, 'last7');
      and.push({ createdAt: { gte: range.from, lt: range.to } });
    }

    const where: Prisma.StockMovementWhereInput = and.length ? { AND: and } : {};

    const [total, rows] = await Promise.all([
      prisma.stockMovement.count({ where }),
      prisma.stockMovement.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          variant: {
            select: {
              id: true,
              colour: true,
              sku: true,
              productId: true,
              product: {
                select: { name: true, images: { orderBy: { position: 'asc' }, take: 1, select: { url: true } } },
              },
            },
          },
          user: { select: { name: true } },
        },
      }),
    ]);

    const items = rows.map((m) => ({
      id: m.id,
      type: m.type,
      quantity: m.quantity,
      balanceAfter: m.balanceAfter,
      reason: m.reason,
      reference: m.reference,
      createdAt: m.createdAt,
      variantId: m.variantId,
      sku: m.variant.sku,
      colour: m.variant.colour,
      productId: m.variant.productId,
      productName: m.variant.product.name,
      image: m.variant.product.images[0]?.url ?? null,
      userName: m.user?.name ?? null,
    }));

    res.json({ items, page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) });
  }),
);

const addSchema = z.object({
  variantId: z.string().min(1, 'Choose a saree.'),
  quantity: z.number().int('Quantity must be a whole number.').min(1, 'Quantity must be at least 1.').max(100000),
  reason: z.string().trim().max(200).optional(),
});

const removeSchema = z.object({
  variantId: z.string().min(1, 'Choose a saree.'),
  quantity: z.number().int('Quantity must be a whole number.').min(1, 'Quantity must be at least 1.').max(100000),
  reason: z.string().trim().min(2, 'Please enter a reason for removing stock.').max(200),
});

const adjustSchema = z.object({
  variantId: z.string().min(1, 'Choose a saree.'),
  newQuantity: z.number().int('Quantity must be a whole number.').min(0, 'Quantity cannot be negative.').max(100000),
  reason: z.string().trim().min(2, 'Please enter a reason for the adjustment.').max(200),
});

router.post(
  '/add',
  requireRole(...MANAGERS),
  asyncHandler(async (req, res) => {
    const data = addSchema.parse(req.body);
    const userId = req.user!.id;

    const result = await prisma.$transaction(async (tx) => {
      const v = await lockVariant(tx, data.variantId);
      if (v.product.archived) throw new ApiError(409, 'This saree is archived. Restore it before adding stock.');
      const balance = v.quantity + data.quantity;
      await tx.productVariant.update({ where: { id: v.id }, data: { quantity: balance } });
      if (v.trackingType === 'INDIVIDUAL') await addUnits(tx, v.id, v.sku, data.quantity);
      await tx.stockMovement.create({
        data: {
          variantId: v.id,
          type: 'ADDITION',
          quantity: data.quantity,
          balanceAfter: balance,
          reason: data.reason || 'Stock added',
          reference: null,
          userId,
        },
      });
      return { ...v, quantity: balance };
    });

    const settings = await getSettings();
    res.status(201).json({
      variant: serializeVariant(result, settings.lowStockThreshold, req.user!.role),
      message: `Added ${data.quantity} piece${data.quantity === 1 ? '' : 's'}.`,
    });
  }),
);

router.post(
  '/remove',
  requireRole(...MANAGERS),
  asyncHandler(async (req, res) => {
    const data = removeSchema.parse(req.body);
    const userId = req.user!.id;

    const result = await prisma.$transaction(async (tx) => {
      const v = await lockVariant(tx, data.variantId);
      if (data.quantity > v.quantity) {
        throw new ApiError(409, `Only ${v.quantity} piece${v.quantity === 1 ? '' : 's'} available for ${v.product.name} (${v.colour}).`);
      }
      const balance = v.quantity - data.quantity;
      await tx.productVariant.update({ where: { id: v.id }, data: { quantity: balance } });
      if (v.trackingType === 'INDIVIDUAL') await retireUnits(tx, v.id, data.quantity);
      await tx.stockMovement.create({
        data: {
          variantId: v.id,
          type: 'REMOVAL',
          quantity: -data.quantity,
          balanceAfter: balance,
          reason: data.reason,
          reference: null,
          userId,
        },
      });
      return { ...v, quantity: balance };
    });

    const settings = await getSettings();
    res.json({
      variant: serializeVariant(result, settings.lowStockThreshold, req.user!.role),
      message: `Removed ${data.quantity} piece${data.quantity === 1 ? '' : 's'}.`,
    });
  }),
);

router.post(
  '/adjust',
  requireRole(...MANAGERS),
  asyncHandler(async (req, res) => {
    const data = adjustSchema.parse(req.body);
    const userId = req.user!.id;

    const result = await prisma.$transaction(async (tx) => {
      const v = await lockVariant(tx, data.variantId);
      const delta = data.newQuantity - v.quantity;
      if (delta === 0) throw new ApiError(400, 'Stock is already at that quantity.');
      await tx.productVariant.update({ where: { id: v.id }, data: { quantity: data.newQuantity } });
      if (v.trackingType === 'INDIVIDUAL') {
        if (delta > 0) await addUnits(tx, v.id, v.sku, delta);
        else await retireUnits(tx, v.id, -delta);
      }
      await tx.stockMovement.create({
        data: {
          variantId: v.id,
          type: 'ADJUSTMENT',
          quantity: delta,
          balanceAfter: data.newQuantity,
          reason: data.reason,
          reference: null,
          userId,
        },
      });
      return { ...v, quantity: data.newQuantity };
    });

    const settings = await getSettings();
    res.json({
      variant: serializeVariant(result, settings.lowStockThreshold, req.user!.role),
      message: 'Stock adjusted.',
    });
  }),
);

export default router;
