import type { Product, ProductImage, ProductVariant, Role, Settings } from '@prisma/client';

export type StockStatus = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';

export const num = (value: unknown): number => {
  if (value === null || value === undefined) return 0;
  return Number(value);
};

export const numOrNull = (value: unknown): number | null => {
  if (value === null || value === undefined) return null;
  return Number(value);
};

export function stockStatus(quantity: number, threshold: number): StockStatus {
  if (quantity <= 0) return 'OUT_OF_STOCK';
  if (quantity <= threshold) return 'LOW_STOCK';
  return 'IN_STOCK';
}

/** Purchase price and costing are visible to owners and inventory managers only. */
export function canSeeCost(role: Role | string): boolean {
  return role === 'OWNER' || role === 'INVENTORY_MANAGER';
}

export function serializeImage(img: ProductImage) {
  return {
    id: img.id,
    url: img.url,
    position: img.position,
    variantId: img.variantId,
  };
}

export function serializeVariant(v: ProductVariant, threshold: number, role: Role | string) {
  return {
    id: v.id,
    productId: v.productId,
    colour: v.colour,
    sku: v.sku,
    sellingPrice: num(v.sellingPrice),
    purchasePrice: canSeeCost(role) ? numOrNull(v.purchasePrice) : undefined,
    trackingType: v.trackingType,
    quantity: v.quantity,
    stockStatus: stockStatus(v.quantity, threshold),
    createdAt: v.createdAt,
    updatedAt: v.updatedAt,
  };
}

export function serializeProduct(
  product: Product & { images: ProductImage[]; variants: ProductVariant[] },
  settings: Pick<Settings, 'lowStockThreshold'>,
  role: Role | string,
) {
  const threshold = settings.lowStockThreshold;
  return {
    id: product.id,
    name: product.name,
    fabric: product.fabric,
    design: product.design,
    category: product.category,
    description: product.description,
    defaultSellingPrice: num(product.defaultSellingPrice),
    published: product.published,
    featured: product.featured,
    archived: product.archived,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
    images: product.images.map(serializeImage),
    variants: product.variants.map((v) => serializeVariant(v, threshold, role)),
  };
}

/** Public catalogue shape. Never includes cost, exact stock counts or internal flags. */
export function serializePublicProduct(
  product: Product & { images: ProductImage[]; variants: ProductVariant[] },
  threshold: number,
) {
  const variants = product.variants.map((v) => ({
    id: v.id,
    colour: v.colour,
    sku: v.sku,
    sellingPrice: num(v.sellingPrice),
    inStock: v.quantity > 0,
    stockStatus: stockStatus(v.quantity, threshold),
  }));
  const prices = variants.map((v) => v.sellingPrice);
  const available = variants.some((v) => v.inStock);
  return {
    id: product.id,
    name: product.name,
    fabric: product.fabric,
    design: product.design,
    category: product.category,
    description: product.description,
    featured: product.featured,
    minPrice: prices.length ? Math.min(...prices) : num(product.defaultSellingPrice),
    maxPrice: prices.length ? Math.max(...prices) : num(product.defaultSellingPrice),
    available,
    images: product.images.map((i) => ({ id: i.id, url: i.url })),
    variants,
    createdAt: product.createdAt,
  };
}
