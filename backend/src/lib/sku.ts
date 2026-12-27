import type { Prisma } from '@prisma/client';

type Tx = Prisma.TransactionClient;

/** Atomic counter increment inside the current transaction. */
export async function nextCounter(tx: Tx, key: string): Promise<number> {
  const rows = await tx.$queryRaw<{ value: number }[]>`
    INSERT INTO "Counter" ("key", "value") VALUES (${key}, 1)
    ON CONFLICT ("key") DO UPDATE SET "value" = "Counter"."value" + 1
    RETURNING "value"
  `;
  return rows[0].value;
}

export function skuPrefix(category: string): string {
  const letters = category.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return letters.slice(0, 3) || 'GEN';
}

/** Generates a unique SKU such as SF-BAN-0001. Never asks the user. */
export async function generateSku(tx: Tx, category: string): Promise<string> {
  const code = skuPrefix(category);
  const n = await nextCounter(tx, `sku:${code}`);
  return `SF-${code}-${String(n).padStart(4, '0')}`;
}

export async function generateSaleNumber(tx: Tx): Promise<string> {
  const n = await nextCounter(tx, 'sale');
  return `SL-${String(n).padStart(6, '0')}`;
}
