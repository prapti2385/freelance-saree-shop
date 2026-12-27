import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../db';
import { ApiError, asyncHandler } from '../lib/http';
import { createSession, destroySession, publicUser, requireAuth } from '../lib/auth';

const router = Router();

// Simple in-memory login throttle: 8 failed attempts per email per 15 minutes.
const failures = new Map<string, { count: number; first: number }>();
const MAX_FAILURES = 8;
const WINDOW_MS = 15 * 60 * 1000;

function checkThrottle(email: string) {
  const entry = failures.get(email);
  if (!entry) return;
  if (Date.now() - entry.first > WINDOW_MS) {
    failures.delete(email);
    return;
  }
  if (entry.count >= MAX_FAILURES) {
    throw new ApiError(429, 'Too many failed attempts. Please wait a few minutes and try again.');
  }
}

function recordFailure(email: string) {
  const entry = failures.get(email);
  if (!entry || Date.now() - entry.first > WINDOW_MS) {
    failures.set(email, { count: 1, first: Date.now() });
  } else {
    entry.count += 1;
  }
}

router.get(
  '/status',
  asyncHandler(async (_req, res) => {
    const userCount = await prisma.user.count();
    res.json({ needsSetup: userCount === 0, setupKeyRequired: Boolean(process.env.SETUP_KEY) });
  }),
);

const setupSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name.').max(80),
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(100),
  phone: z.string().trim().max(20).optional(),
  shopName: z.string().trim().min(1, 'Please enter your shop name.').max(100),
  setupKey: z.string().optional(),
});

/**
 * First-time owner setup. This endpoint works only while no user exists,
 * so nobody can register a public admin account later.
 */
router.post(
  '/setup',
  asyncHandler(async (req, res) => {
    const data = setupSchema.parse(req.body);

    if (process.env.SETUP_KEY && data.setupKey !== process.env.SETUP_KEY) {
      throw new ApiError(403, 'The setup key is not correct.');
    }

    const user = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(918273645)`;
      const count = await tx.user.count();
      if (count > 0) throw new ApiError(409, 'Setup is already complete. Please log in.');
      const passwordHash = await bcrypt.hash(data.password, 11);
      const created = await tx.user.create({
        data: {
          name: data.name,
          email: data.email.toLowerCase(),
          phone: data.phone || null,
          passwordHash,
          role: 'OWNER',
          active: true,
        },
      });
      await tx.settings.upsert({
        where: { id: 'default' },
        update: { shopName: data.shopName },
        create: { id: 'default', shopName: data.shopName },
      });
      return created;
    });

    await createSession(user.id, res);
    res.status(201).json({ user: publicUser(user) });
  }),
);

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
});

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const data = loginSchema.parse(req.body);
    const email = data.email.toLowerCase();
    checkThrottle(email);

    const user = await prisma.user.findUnique({ where: { email } });
    const ok = user ? await bcrypt.compare(data.password, user.passwordHash) : false;
    if (!user || !ok) {
      recordFailure(email);
      throw new ApiError(401, 'Incorrect email or password.');
    }
    if (!user.active) {
      throw new ApiError(403, 'This account is deactivated. Contact the shop owner.');
    }

    failures.delete(email);
    await createSession(user.id, res);
    res.json({ user: publicUser(user) });
  }),
);

router.post(
  '/logout',
  asyncHandler(async (req, res) => {
    await destroySession(req, res);
    res.json({ ok: true });
  }),
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ user: publicUser(req.user!) });
  }),
);

export default router;
