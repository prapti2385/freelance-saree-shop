import { Router } from 'express';
import multer from 'multer';
import { ApiError, asyncHandler } from '../lib/http';
import { requireAuth, requireRole } from '../lib/auth';
import { storageMode, uploadImage } from '../lib/storage';

const router = Router();
router.use(requireAuth, requireRole('OWNER', 'INVENTORY_MANAGER'));

const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 6 * 1024 * 1024, files: 8 },
  fileFilter: (_req, file, cb) => {
    if (!allowed.includes(file.mimetype)) {
      cb(new ApiError(400, 'Only JPG, PNG or WebP images are allowed.'));
      return;
    }
    cb(null, true);
  },
});

/** Upload one or more images. Returns stored URLs (Cloudinary when configured, local disk otherwise). */
router.post(
  '/',
  upload.array('images', 8),
  asyncHandler(async (req, res) => {
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    if (!files.length) throw new ApiError(400, 'Choose at least one image.');
    const images = [];
    for (const file of files) {
      images.push(await uploadImage(file.buffer, file.mimetype));
    }
    res.status(201).json({ images, storage: storageMode });
  }),
);

export default router;
