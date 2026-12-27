import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../db';
import { ApiError, asyncHandler, parsePagination } from '../lib/http';
import { getSettings } from '../lib/inventory';
import { serializePublicProduct } from '../lib/serialize';

const router = Router();

const publicInclude = {
  images: { orderBy: { position: 'asc' as const } },
  variants: { orderBy: { createdAt: 'asc' as const } },
};

/** Public shop information used by the customer-facing website. */
router.get(
  '/shop',
  asyncHandler(async (_req, res) => {
    const s = await getSettings();
    res.json({
      shop: {
        shopName: s.shopName,
        tagline: s.tagline,
        contactPhone: s.contactPhone,
        whatsappNumber: s.whatsappNumber,
        address: s.address,
        email: s.email,
      },
    });
  }),
);

router.get(
  '/filters',
  asyncHandler(async (_req, res) => {
    const [settings, products, variants, bounds] = await Promise.all([
      getSettings(),
      prisma.product.findMany({
        where: { published: true, archived: false },
        select: { fabric: true, category: true, design: true },
      }),
      prisma.productVariant.findMany({
        where: { product: { published: true, archived: false } },
        select: { colour: true },
        distinct: ['colour'],
      }),
      prisma.productVariant.aggregate({
        where: { product: { published: true, archived: false } },
        _min: { sellingPrice: true },
        _max: { sellingPrice: true },
      }),
    ]);
    void settings;
    const uniq = (arr: string[]) => Array.from(new Set(arr.map((s) => s.trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b));
    res.json({
      fabrics: uniq(products.map((p) => p.fabric)),
      categories: uniq(products.map((p) => p.category)),
      designs: uniq(products.map((p) => p.design)),
      colours: uniq(variants.map((v) => v.colour)),
      minPrice: bounds._min.sellingPrice ? Number(bounds._min.sellingPrice) : 0,
      maxPrice: bounds._max.sellingPrice ? Number(bounds._max.sellingPrice) : 0,
    });
  }),
);

/** Published, in-stock sarees for the public catalogue. Safe customer-facing fields only. */
router.get(
  '/products',
  asyncHandler(async (req, res) => {
    const q = req.query;
    const { page, limit, skip } = parsePagination(q, 12);
    const settings = await getSettings();
    const threshold = settings.lowStockThreshold;

    const search = String(q.search ?? '').trim();
    const colour = String(q.colour ?? '').trim();
    const fabric = String(q.fabric ?? '').trim();
    const category = String(q.category ?? '').trim();
    const design = String(q.design ?? '').trim();
    const minPrice = String(q.minPrice ?? '').trim() === '' ? NaN : Number(q.minPrice);
    const maxPrice = String(q.maxPrice ?? '').trim() === '' ? NaN : Number(q.maxPrice);
    const sort = String(q.sort ?? 'newest');

    const where: Prisma.ProductWhereInput = { archived: false, published: true };
    const and: Prisma.ProductWhereInput[] = [];

    const variantSome: Prisma.ProductVariantWhereInput = { quantity: { gt: 0 } };
    if (colour) variantSome.colour = { equals: colour, mode: 'insensitive' };
    if (!Number.isNaN(minPrice) || !Number.isNaN(maxPrice)) {
      const price: Prisma.DecimalFilter = {};
      if (!Number.isNaN(minPrice)) price.gte = minPrice;
      if (!Number.isNaN(maxPrice)) price.lte = maxPrice;
      variantSome.sellingPrice = price;
    }
    and.push({ variants: { some: variantSome } });

    if (fabric) and.push({ fabric: { equals: fabric, mode: 'insensitive' } });
    if (category) and.push({ category: { equals: category, mode: 'insensitive' } });
    if (design) and.push({ design: { equals: design, mode: 'insensitive' } });
    if (q.featured === 'true') and.push({ featured: true });
    if (search) {
      and.push({
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { design: { contains: search, mode: 'insensitive' } },
          { fabric: { contains: search, mode: 'insensitive' } },
          { category: { contains: search, mode: 'insensitive' } },
          { variants: { some: { colour: { contains: search, mode: 'insensitive' } } } },
          { variants: { some: { sku: { contains: search, mode: 'insensitive' } } } },
        ],
      });
    }

    where.AND = and;

    let orderBy: Prisma.ProductOrderByWithRelationInput[];
    switch (sort) {
      case 'price_asc':
        orderBy = [{ defaultSellingPrice: 'asc' }];
        break;
      case 'price_desc':
        orderBy = [{ defaultSellingPrice: 'desc' }];
        break;
      case 'name':
        orderBy = [{ name: 'asc' }];
        break;
      default:
        orderBy = [{ createdAt: 'desc' }];
    }

    const [total, products] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({ where, orderBy, skip, take: limit, include: publicInclude }),
    ]);

    res.json({
      items: products.map((p) => serializePublicProduct(p, threshold)),
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  }),
);

router.get(
  '/products/:id',
  asyncHandler(async (req, res) => {
    const settings = await getSettings();
    const product = await prisma.product.findFirst({
      where: { id: req.params.id, published: true, archived: false },
      include: publicInclude,
    });
    if (!product) throw new ApiError(404, 'This saree is not available.');
    res.json({ product: serializePublicProduct(product, settings.lowStockThreshold) });
  }),
);

export default router;
