import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { asyncHandler } from '../lib/http';
import { requireAuth, requireRole } from '../lib/auth';
import { getSettings } from '../lib/inventory';

const router = Router();
router.use(requireAuth);

const settingsSchema = z.object({
  shopName: z.string().trim().min(1, 'Shop name is required.').max(100),
  tagline: z.string().trim().max(120),
  contactPhone: z.string().trim().max(20),
  whatsappNumber: z.string().trim().max(20),
  address: z.string().trim().max(300),
  email: z.string().trim().max(120).refine((v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Enter a valid email address.'),
  lowStockThreshold: z.number().int('Threshold must be a whole number.').min(0, 'Threshold cannot be negative.').max(50),
});

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const settings = await getSettings();
    res.json({ settings });
  }),
);

router.put(
  '/',
  requireRole('OWNER'),
  asyncHandler(async (req, res) => {
    const data = settingsSchema.parse(req.body);
    const settings = await prisma.settings.upsert({
      where: { id: 'default' },
      update: data,
      create: { id: 'default', ...data },
    });
    res.json({ settings });
  }),
);

export default router;
