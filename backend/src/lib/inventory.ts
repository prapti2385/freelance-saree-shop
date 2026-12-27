import type { Prisma, ProductVariant, Settings } from '@prisma/client';
import { prisma } from '../db';
import { ApiError } from './http';

type Tx = Prisma.TransactionClient;

export async function getSettings(): Promise<Settings> {
  return prisma.settings.upsert({ where: { id: 'default' }, update: {}, create: { id: 'default' } });
}

export type LockedVariant = ProductVariant & { product: { id: string; name: string; fabric: string; archived: boolean } };

/** Locks a variant row for the current transaction so concurrent stock changes are serialised. */
export async function lockVariant(tx: Tx, id: string): Promise<LockedVariant> {
  const rows = await tx.$queryRaw<{ id: string }[]>`SELECT "id" FROM "ProductVariant" WHERE "id" = ${id} FOR UPDATE`;
  if (!rows.length) throw new ApiError(404, 'Saree variant not found.');
  const variant = await tx.productVariant.findUnique({
    where: { id },
    include: { product: { select: { id: true, name: true, fabric: true, archived: true } } },
  });
  if (!variant) throw new ApiError(404, 'Saree variant not found.');
  return variant;
}

/** Creates physical unit records for INDIVIDUAL tracked stock. */
export async function addUnits(tx: Tx, variantId: string, sku: string, count: number): Promise<void> {
  if (count <= 0) return;
  const existing = await tx.inventoryUnit.count({ where: { variantId } });
  const data = Array.from({ length: count }, (_, i) => ({
    variantId,
    code: `${sku}-U${String(existing + i + 1).padStart(3, '0')}`,
    status: 'AVAILABLE' as const,
  }));
  await tx.inventoryUnit.createMany({ data });
}

/** Marks the oldest available units as SOLD and links them to a sale item. */
export async function sellUnits(tx: Tx, variantId: string, count: number, saleItemId: string): Promise<void> {
  if (count <= 0) return;
  const units = await tx.inventoryUnit.findMany({
    where: { variantId, status: 'AVAILABLE' },
    orderBy: { createdAt: 'asc' },
    take: count,
    select: { id: true },
  });
  if (units.length < count) {
    throw new ApiError(409, 'Tracked pieces are missing for this saree. Please adjust the stock and try again.');
  }
  await tx.inventoryUnit.updateMany({
    where: { id: { in: units.map((u) => u.id) } },
    data: { status: 'SOLD', saleItemId },
  });
}

/** Marks available units as REMOVED when stock is removed or adjusted down. */
export async function retireUnits(tx: Tx, variantId: string, count: number): Promise<void> {
  if (count <= 0) return;
  const units = await tx.inventoryUnit.findMany({
    where: { variantId, status: 'AVAILABLE' },
    orderBy: { createdAt: 'desc' },
    take: count,
    select: { id: true },
  });
  if (units.length) {
    await tx.inventoryUnit.updateMany({
      where: { id: { in: units.map((u) => u.id) } },
      data: { status: 'REMOVED' },
    });
  }
}

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
