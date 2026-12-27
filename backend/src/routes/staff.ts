import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { Role } from '@prisma/client';
import { prisma } from '../db';
import { ApiError, asyncHandler } from '../lib/http';
import { publicUser, requireAuth, requireRole } from '../lib/auth';

const router = Router();
router.use(requireAuth, requireRole('OWNER'));

const createSchema = z.object({
  name: z.string().trim().min(2, 'Please enter the staff name.').max(80),
  email: z.string().trim().email('Enter a valid email address.'),
  phone: z.string().trim().max(20).optional().nullable(),
  role: z.enum(['OWNER', 'INVENTORY_MANAGER', 'SALES_STAFF']),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(100),
});

const updateSchema = z.object({
  name: z.string().trim().min(2, 'Please enter the staff name.').max(80).optional(),
  phone: z.string().trim().max(20).optional().nullable(),
  role: z.enum(['OWNER', 'INVENTORY_MANAGER', 'SALES_STAFF']).optional(),
  active: z.boolean().optional(),
});

async function activeOwnerCount(excludeId?: string) {
  return prisma.user.count({
    where: { role: 'OWNER', active: true, ...(excludeId ? { id: { not: excludeId } } : {}) },
  });
}

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const users = await prisma.user.findMany({ orderBy: { createdAt: 'asc' } });
    res.json({ staff: users.map(publicUser) });
  }),
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const data = createSchema.parse(req.body);
    const email = data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw new ApiError(409, 'A staff account with this email already exists.');
    const passwordHash = await bcrypt.hash(data.password, 11);
    const created = await prisma.user.create({
      data: {
        name: data.name,
        email,
        phone: data.phone?.trim() || null,
        role: data.role as Role,
        passwordHash,
        active: true,
      },
    });
    res.status(201).json({ staff: publicUser(created) });
  }),
);

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const data = updateSchema.parse(req.body);
    const target = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!target) throw new ApiError(404, 'Staff member not found.');

    const isSelf = target.id === req.user!.id;

    if (isSelf && data.active === false) {
      throw new ApiError(400, 'You cannot deactivate your own account.');
    }
    if (isSelf && data.role && data.role !== 'OWNER') {
      throw new ApiError(400, 'You cannot change the role of your own account.');
    }

    const losesOwner = target.role === 'OWNER' && target.active && ((data.role && data.role !== 'OWNER') || data.active === false);
    if (losesOwner) {
      const others = await activeOwnerCount(target.id);
      if (others < 1) throw new ApiError(400, 'At least one active owner is required.');
    }

    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: target.id },
        data: {
          ...(data.name !== undefined ? { name: data.name } : {}),
          ...(data.phone !== undefined ? { phone: data.phone?.trim() || null } : {}),
          ...(data.role !== undefined ? { role: data.role as Role } : {}),
          ...(data.active !== undefined ? { active: data.active } : {}),
        },
      });
      // Deactivated or role-changed users lose their active sessions.
      if (data.active === false || (data.role !== undefined && data.role !== target.role)) {
        await tx.session.deleteMany({ where: { userId: target.id, ...(isSelf && req.sessionId ? { id: { not: req.sessionId } } : {}) } });
      }
      return user;
    });

    res.json({ staff: publicUser(updated) });
  }),
);

router.post(
  '/:id/password',
  asyncHandler(async (req, res) => {
    const data = z.object({ password: z.string().min(8, 'Password must be at least 8 characters.').max(100) }).parse(req.body);
    const target = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!target) throw new ApiError(404, 'Staff member not found.');
    const passwordHash = await bcrypt.hash(data.password, 11);
    await prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: target.id }, data: { passwordHash } });
      await tx.session.deleteMany({
        where: { userId: target.id, ...(target.id === req.user!.id && req.sessionId ? { id: { not: req.sessionId } } : {}) },
      });
    });
    res.json({ ok: true, message: 'Password updated.' });
  }),
);

export default router;
