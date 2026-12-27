import { Router } from 'express';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import QRCode from 'qrcode';
import { prisma } from '../db';
import { ApiError, asyncHandler, parsePagination } from '../lib/http';
import { requireAuth, requireRole } from '../lib/auth';
import { generateSku } from '../lib/sku';
import { addUnits, getSettings } from '../lib/inventory';
import { serializeProduct, serializeVariant } from '../lib/serialize';
import { deleteImage } from '../lib/storage';

const MANAGERS = ['OWNER', 'INVENTORY_MANAGER'] as const;

const imageSchema = z.object({
  url: z.string().min(1).max(1000),
  publicId: z.string().max(300).nullable().optional(),
});

const createProductSchema = z.object({
  name: z.string().trim().min(2, 'Saree name is required.').max(120),
  fabric: z.string().trim().max(60).optional().default(''),
  design: z.string().trim().max(80).optional().default(''),
  category: z.string().trim().max(60).optional().default(''),
  description: z.string().trim().max(4000).nullable().optional(),
  defaultSellingPrice: z.number().positive('Selling price must be greater than 0.').max(10000000),
  published: z.boolean().optional().default(false),
  featured: z.boolean().optional().default(false),
  colour: z.string().trim().min(1, 'Colour is required.').max(60),
  sellingPrice: z.number().positive('Selling price must be greater than 0.').max(10000000).optional(),
  purchasePrice: z.number().min(0, 'Purchase price cannot be negative.').max(10000000).nullable().optional(),
  trackingType: z.enum(['BULK', 'INDIVIDUAL']).optional().default('BULK'),
  initialQuantity: z.number().int('Quantity must be a whole number.').min(0).max(100000).optional().default(0),
  images: z.array(imageSchema).max(10).optional().default([]),
});

const updateProductSchema = z.object({
  name: z.string().trim().min(2, 'Saree name is required.').max(120).optional(),
  fabric: z.string().trim().max(60).optional(),
  design: z.string().trim().max(80).optional(),
  category: z.string().trim().max(60).optional(),
  description: z.string().trim().max(4000).nullable().optional(),
  defaultSellingPrice: z.number().positive('Selling price must be greater than 0.').max(10000000).optional(),
  published: z.boolean().optional(),
  featured: z.boolean().optional(),
  archived: z.boolean().optional(),
});

const createVariantSchema = z.object({
  colour: z.string().trim().min(1, 'Colour is required.').max(60),
  sellingPrice: z.number().positive('Selling price must be greater than 0.').max(10000000).optional(),
  purchasePrice: z.number().min(0, 'Purchase price cannot be negative.').max(10000000).nullable().optional(),
  trackingType: z.enum(['BULK', 'INDIVIDUAL']).optional().default('BULK'),
  initialQuantity: z.number().int('Quantity must be a whole number.').min(0).max(100000).optional().default(0),
});

const updateVariantSchema = z.object({
  colour: z.string().trim().min(1, 'Colour is required.').max(60).optional(),
  sellingPrice: z.number().positive('Selling price must be greater than 0.').max(10000000).optional(),
  purchasePrice: z.number().min(0, 'Purchase price cannot be negative.').max(10000000).nullable().optional(),
  trackingType: z.enum(['BULK', 'INDIVIDUAL']).optional(),
});

export const productsRouter = Router();
productsRouter.use(requireAuth);

const productInclude = {
  images: { orderBy: { position: 'asc' as const } },
  variants: { orderBy: { createdAt: 'asc' as const } },
};

async function loadProduct(id: string) {
  return prisma.product.findUnique({ where: { id }, include: productInclude });
}

/** Flattened inventory rows: one row per colour variant (each has its own SKU and stock). */
productsRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const q = req.query;
    const { page, limit, skip } = parsePagination(q, 24);
    const settings = await getSettings();
    const threshold = settings.lowStockThreshold;

    const search = String(q.search ?? '').trim();
    const status = String(q.status ?? '').trim();
    const published = q.published;
    const fabric = String(q.fabric ?? '').trim();
    const colour = String(q.colour ?? '').trim();
    const category = String(q.category ?? '').trim();
    const design = String(q.design ?? '').trim();
    const minPrice = Number(q.minPrice);
    const maxPrice = Number(q.maxPrice);
    const sort = String(q.sort ?? 'newest');

    const where: Prisma.ProductVariantWhereInput = {};
    const and: Prisma.ProductVariantWhereInput[] = [];

    and.push({ product: { archived: false } });
    if (published === 'true') and.push({ product: { published: true } });
    if (published === 'false') and.push({ product: { published: false } });
    if (fabric) and.push({ product: { fabric: { equals: fabric, mode: 'insensitive' } } });
    if (category) and.push({ product: { category: { equals: category, mode: 'insensitive' } } });
    if (design) and.push({ product: { design: { equals: design, mode: 'insensitive' } } });
    if (colour) and.push({ colour: { equals: colour, mode: 'insensitive' } });

    if (search) {
      and.push({
        OR: [
          { sku: { contains: search, mode: 'insensitive' } },
          { colour: { contains: search, mode: 'insensitive' } },
          { product: { name: { contains: search, mode: 'insensitive' } } },
          { product: { design: { contains: search, mode: 'insensitive' } } },
          { product: { fabric: { contains: search, mode: 'insensitive' } } },
          { product: { category: { contains: search, mode: 'insensitive' } } },
        ],
      });
    }

    if (!Number.isNaN(minPrice) || !Number.isNaN(maxPrice)) {
      const price: Prisma.DecimalFilter = {};
      if (!Number.isNaN(minPrice) && String(q.minPrice ?? '') !== '') price.gte = minPrice;
      if (!Number.isNaN(maxPrice) && String(q.maxPrice ?? '') !== '') price.lte = maxPrice;
      if (price.gte !== undefined || price.lte !== undefined) and.push({ sellingPrice: price });
    }

    if (status === 'available') and.push({ quantity: { gt: 0 } });
    if (status === 'in_stock') and.push({ quantity: { gt: threshold } });
    if (status === 'low_stock') and.push({ quantity: { gt: 0, lte: threshold } });
    if (status === 'out_of_stock') and.push({ quantity: { lte: 0 } });

    if (and.length) where.AND = and;

    let orderBy: Prisma.ProductVariantOrderByWithRelationInput[];
    switch (sort) {
      case 'name':
        orderBy = [{ product: { name: 'asc' } }, { colour: 'asc' }];
        break;
      case 'price_asc':
        orderBy = [{ sellingPrice: 'asc' }];
        break;
      case 'price_desc':
        orderBy = [{ sellingPrice: 'desc' }];
        break;
      case 'stock_asc':
        orderBy = [{ quantity: 'asc' }];
        break;
      case 'stock_desc':
        orderBy = [{ quantity: 'desc' }];
        break;
      default:
        orderBy = [{ createdAt: 'desc' }];
    }

    const [total, variants] = await Promise.all([
      prisma.productVariant.count({ where }),
      prisma.productVariant.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: {
          product: {
            select: {
              id: true,
              name: true,
              design: true,
              fabric: true,
              category: true,
              published: true,
              archived: true,
              createdAt: true,
              images: { orderBy: { position: 'asc' }, take: 1 },
            },
          },
        },
      }),
    ]);

    const items = variants.map((v) => {
      const sv = serializeVariant(v, threshold, req.user!.role);
      return {
        ...sv,
        name: v.product.name,
        design: v.product.design,
        fabric: v.product.fabric,
        category: v.product.category,
        published: v.product.published,
        image: v.product.images[0]?.url ?? null,
      };
    });

    res.json({ items, page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)), threshold });
  }),
);

/** Distinct filter values for the inventory filter sheet. */
productsRouter.get(
  '/filters',
  asyncHandler(async (_req, res) => {
    const [variants, fabrics, categories, designs] = await Promise.all([
      prisma.productVariant.findMany({
        where: { product: { archived: false } },
        select: { colour: true },
        distinct: ['colour'],
      }),
      prisma.product.findMany({ where: { archived: false }, select: { fabric: true }, distinct: ['fabric'], orderBy: { fabric: 'asc' } }),
      prisma.product.findMany({ where: { archived: false }, select: { category: true }, distinct: ['category'], orderBy: { category: 'asc' } }),
      prisma.product.findMany({ where: { archived: false }, select: { design: true }, distinct: ['design'], orderBy: { design: 'asc' } }),
    ]);
    res.json({
      fabrics: fabrics.map((f) => f.fabric).filter(Boolean),
      categories: categories.map((c) => c.category).filter(Boolean),
      designs: designs.map((d) => d.design).filter(Boolean),
      colours: variants.map((v) => v.colour).filter(Boolean).sort((a, b) => a.localeCompare(b)),
    });
  }),
);

productsRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const product = await loadProduct(req.params.id);
    if (!product) throw new ApiError(404, 'Saree not found.');
    const settings = await getSettings();
    res.json({ product: serializeProduct(product, settings, req.user!.role), threshold: settings.lowStockThreshold });
  }),
);

productsRouter.post(
  '/',
  requireRole(...MANAGERS),
  asyncHandler(async (req, res) => {
    const data = createProductSchema.parse(req.body);
    const userId = req.user!.id;

    const productId = await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          name: data.name,
          fabric: data.fabric,
          design: data.design,
          category: data.category,
          description: data.description || null,
          defaultSellingPrice: data.defaultSellingPrice,
          published: data.published,
          featured: data.featured,
          createdById: userId,
        },
      });

      const sku = await generateSku(tx, data.category);
      const variant = await tx.productVariant.create({
        data: {
          productId: created.id,
          colour: data.colour,
          sku,
          sellingPrice: data.sellingPrice ?? data.defaultSellingPrice,
          purchasePrice: data.purchasePrice ?? null,
          trackingType: data.trackingType,
          quantity: data.initialQuantity,
        },
      });

      if (data.initialQuantity > 0) {
        await tx.stockMovement.create({
          data: {
            variantId: variant.id,
            type: 'OPENING',
            quantity: data.initialQuantity,
            balanceAfter: data.initialQuantity,
            reason: 'Opening stock',
            reference: sku,
            userId,
          },
        });
        if (data.trackingType === 'INDIVIDUAL') {
          await addUnits(tx, variant.id, sku, data.initialQuantity);
        }
      }

      if (data.images.length) {
        await tx.productImage.createMany({
          data: data.images.map((img, i) => ({
            productId: created.id,
            url: img.url,
            publicId: img.publicId ?? null,
            position: i,
          })),
        });
      }

      return created.id;
    });

    const product = await loadProduct(productId);
    const settings = await getSettings();
    res.status(201).json({ product: serializeProduct(product!, settings, req.user!.role) });
  }),
);

/** Edit product information only. Stock quantities are never changed here. */
productsRouter.patch(
  '/:id',
  requireRole(...MANAGERS),
  asyncHandler(async (req, res) => {
    const data = updateProductSchema.parse(req.body);
    const existing = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!existing) throw new ApiError(404, 'Saree not found.');

    if (data.archived === true && existing.archived === false) {
      const remaining = await prisma.productVariant.aggregate({
        where: { productId: existing.id },
        _sum: { quantity: true },
      });
      if ((remaining._sum.quantity ?? 0) > 0) {
        throw new ApiError(409, 'This saree still has stock. Sell it or remove the stock before archiving.');
      }
    }

    await prisma.product.update({
      where: { id: existing.id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.fabric !== undefined ? { fabric: data.fabric } : {}),
        ...(data.design !== undefined ? { design: data.design } : {}),
        ...(data.category !== undefined ? { category: data.category } : {}),
        ...(data.description !== undefined ? { description: data.description || null } : {}),
        ...(data.defaultSellingPrice !== undefined ? { defaultSellingPrice: data.defaultSellingPrice } : {}),
        ...(data.published !== undefined ? { published: data.published } : {}),
        ...(data.featured !== undefined ? { featured: data.featured } : {}),
        ...(data.archived !== undefined ? { archived: data.archived } : {}),
      },
    });

    const product = await loadProduct(existing.id);
    const settings = await getSettings();
    res.json({ product: serializeProduct(product!, settings, req.user!.role) });
  }),
);

/** Archive a product (soft delete). It disappears from inventory and the catalogue. */
productsRouter.delete(
  '/:id',
  requireRole(...MANAGERS),
  asyncHandler(async (req, res) => {
    const existing = await prisma.product.findUnique({
      where: { id: req.params.id },
      include: { variants: { select: { quantity: true } } },
    });
    if (!existing) throw new ApiError(404, 'Saree not found.');
    const totalStock = existing.variants.reduce((sum, v) => sum + v.quantity, 0);
    if (totalStock > 0) {
      throw new ApiError(409, 'This saree still has stock. Sell it or remove the stock before archiving.');
    }
    await prisma.product.update({ where: { id: existing.id }, data: { archived: true, published: false } });
    res.json({ ok: true });
  }),
);

productsRouter.post(
  '/:id/images',
  requireRole(...MANAGERS),
  asyncHandler(async (req, res) => {
    const data = z.object({ images: z.array(imageSchema).min(1, 'Choose at least one image.').max(10) }).parse(req.body);
    const product = await prisma.product.findUnique({ where: { id: req.params.id }, include: { images: true } });
    if (!product) throw new ApiError(404, 'Saree not found.');
    if (product.images.length + data.images.length > 10) {
      throw new ApiError(400, 'A saree can have up to 10 images.');
    }
    const start = product.images.length ? Math.max(...product.images.map((i) => i.position)) + 1 : 0;
    await prisma.productImage.createMany({
      data: data.images.map((img, i) => ({
        productId: product.id,
        url: img.url,
        publicId: img.publicId ?? null,
        position: start + i,
      })),
    });
    const updated = await loadProduct(product.id);
    const settings = await getSettings();
    res.status(201).json({ product: serializeProduct(updated!, settings, req.user!.role) });
  }),
);

productsRouter.patch(
  '/:id/images/reorder',
  requireRole(...MANAGERS),
  asyncHandler(async (req, res) => {
    const data = z.object({ imageIds: z.array(z.string().min(1)).min(1) }).parse(req.body);
    const images = await prisma.productImage.findMany({ where: { productId: req.params.id } });
    if (images.length === 0) throw new ApiError(404, 'No images found for this saree.');
    const known = new Set(images.map((i) => i.id));
    if (data.imageIds.length !== images.length || data.imageIds.some((id) => !known.has(id))) {
      throw new ApiError(400, 'The image order is out of date. Please refresh and try again.');
    }
    await prisma.$transaction(
      data.imageIds.map((id, index) =>
        prisma.productImage.update({ where: { id }, data: { position: index } }),
      ),
    );
    const updated = await loadProduct(req.params.id);
    const settings = await getSettings();
    res.json({ product: serializeProduct(updated!, settings, req.user!.role) });
  }),
);

productsRouter.delete(
  '/:id/images/:imageId',
  requireRole(...MANAGERS),
  asyncHandler(async (req, res) => {
    const image = await prisma.productImage.findFirst({
      where: { id: req.params.imageId, productId: req.params.id },
    });
    if (!image) throw new ApiError(404, 'Image not found.');
    await prisma.productImage.delete({ where: { id: image.id } });
    await deleteImage(image.url, image.publicId);
    res.json({ ok: true });
  }),
);

/** Add another colour variant to an existing design. */
productsRouter.post(
  '/:id/variants',
  requireRole(...MANAGERS),
  asyncHandler(async (req, res) => {
    const data = createVariantSchema.parse(req.body);
    const userId = req.user!.id;
    const product = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!product) throw new ApiError(404, 'Saree not found.');
    if (product.archived) throw new ApiError(409, 'Restore the saree before adding a variant.');

    const variantId = await prisma.$transaction(async (tx) => {
      const sku = await generateSku(tx, product.category);
      const variant = await tx.productVariant.create({
        data: {
          productId: product.id,
          colour: data.colour,
          sku,
          sellingPrice: data.sellingPrice ?? product.defaultSellingPrice,
          purchasePrice: data.purchasePrice ?? null,
          trackingType: data.trackingType,
          quantity: data.initialQuantity,
        },
      });
      if (data.initialQuantity > 0) {
        await tx.stockMovement.create({
          data: {
            variantId: variant.id,
            type: 'OPENING',
            quantity: data.initialQuantity,
            balanceAfter: data.initialQuantity,
            reason: 'Opening stock',
            reference: sku,
            userId,
          },
        });
        if (data.trackingType === 'INDIVIDUAL') {
          await addUnits(tx, variant.id, sku, data.initialQuantity);
        }
      }
      return variant.id;
    });

    const settings = await getSettings();
    const variant = await prisma.productVariant.findUnique({ where: { id: variantId } });
    const updated = await loadProduct(product.id);
    res.status(201).json({
      variant: serializeVariant(variant!, settings.lowStockThreshold, req.user!.role),
      product: serializeProduct(updated!, settings, req.user!.role),
    });
  }),
);

productsRouter.get(
  '/:id/qr',
  asyncHandler(async (req, res) => {
    const product = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!product) throw new ApiError(404, 'Saree not found.');
    const base = (process.env.PUBLIC_BASE_URL || 'http://127.0.0.1:3000').replace(/\/$/, '');
    const url = `${base}/catalogue/${product.id}`;
    const dataUrl = await QRCode.toDataURL(url, { width: 360, margin: 1, color: { dark: '#294A68', light: '#FFFFFF' } });
    res.json({ url, dataUrl });
  }),
);

export const variantsRouter = Router();
variantsRouter.use(requireAuth);

variantsRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const settings = await getSettings();
    const v = await prisma.productVariant.findUnique({
      where: { id: req.params.id },
      include: {
        product: {
          select: { id: true, name: true, archived: true, images: { orderBy: { position: 'asc' }, take: 1, select: { url: true } } },
        },
      },
    });
    if (!v) throw new ApiError(404, 'Saree variant not found.');
    res.json({
      variant: {
        ...serializeVariant(v, settings.lowStockThreshold, req.user!.role),
        name: v.product.name,
        productArchived: v.product.archived,
        image: v.product.images[0]?.url ?? null,
      },
      threshold: settings.lowStockThreshold,
    });
  }),
);

/** Edit variant details (colour, price, cost). Quantity is managed only through stock operations. */
variantsRouter.patch(
  '/:id',
  requireRole(...MANAGERS),
  asyncHandler(async (req, res) => {
    const data = updateVariantSchema.parse(req.body);
    const existing = await prisma.productVariant.findUnique({ where: { id: req.params.id } });
    if (!existing) throw new ApiError(404, 'Saree variant not found.');

    if (data.trackingType && data.trackingType !== existing.trackingType) {
      const salesCount = await prisma.saleItem.count({ where: { variantId: existing.id } });
      if (existing.quantity > 0 || salesCount > 0) {
        throw new ApiError(409, 'Tracking type can be changed only when the variant has no stock and no sales.');
      }
    }

    const updated = await prisma.productVariant.update({
      where: { id: existing.id },
      data: {
        ...(data.colour !== undefined ? { colour: data.colour } : {}),
        ...(data.sellingPrice !== undefined ? { sellingPrice: data.sellingPrice } : {}),
        ...(data.purchasePrice !== undefined ? { purchasePrice: data.purchasePrice } : {}),
        ...(data.trackingType !== undefined ? { trackingType: data.trackingType } : {}),
      },
    });
    const settings = await getSettings();
    res.json({ variant: serializeVariant(updated, settings.lowStockThreshold, req.user!.role) });
  }),
);

variantsRouter.delete(
  '/:id',
  requireRole(...MANAGERS),
  asyncHandler(async (req, res) => {
    const existing = await prisma.productVariant.findUnique({
      where: { id: req.params.id },
      include: { product: { include: { variants: { select: { id: true } } } } },
    });
    if (!existing) throw new ApiError(404, 'Saree variant not found.');
    if (existing.quantity > 0) throw new ApiError(409, 'Remove the remaining stock before deleting this variant.');
    const salesCount = await prisma.saleItem.count({ where: { variantId: existing.id } });
    if (salesCount > 0) throw new ApiError(409, 'This variant has sales history and cannot be deleted.');
    if (existing.product.variants.length <= 1) {
      throw new ApiError(409, 'A saree needs at least one colour variant. Archive the saree instead.');
    }
    await prisma.productVariant.delete({ where: { id: existing.id } });
    res.json({ ok: true });
  }),
);
