import './env';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRouter from './routes/auth';
import { productsRouter, variantsRouter } from './routes/products';
import stockRouter from './routes/stock';
import salesRouter from './routes/sales';
import reportsRouter from './routes/reports';
import staffRouter from './routes/staff';
import settingsRouter from './routes/settings';
import publicRouter from './routes/public';
import uploadsRouter from './routes/uploads';
import { errorHandler } from './lib/http';
import { storageMode, uploadDir } from './lib/storage';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false,
    }),
  );

  const origins = (process.env.CORS_ORIGIN || process.env.PUBLIC_BASE_URL || 'http://127.0.0.1:3000,http://localhost:3000')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  app.use(cors({ origin: origins, credentials: true }));

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  // Locally stored images (used when Cloudinary is not configured).
  app.use('/uploads', express.static(uploadDir, { maxAge: '7d', index: false }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, storage: storageMode });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/products', productsRouter);
  app.use('/api/variants', variantsRouter);
  app.use('/api/stock', stockRouter);
  app.use('/api/sales', salesRouter);
  app.use('/api/reports', reportsRouter);
  app.use('/api/staff', staffRouter);
  app.use('/api/settings', settingsRouter);
  app.use('/api/uploads', uploadsRouter);
  app.use('/api/public', publicRouter);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  app.use(errorHandler);
  return app;
}
