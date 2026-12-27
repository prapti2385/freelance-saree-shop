import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { v2 as cloudinary } from 'cloudinary';

const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
const apiKey = process.env.CLOUDINARY_API_KEY;
const apiSecret = process.env.CLOUDINARY_API_SECRET;
const hasCloudinaryUrl = Boolean(process.env.CLOUDINARY_URL);
const useCloudinary = hasCloudinaryUrl || Boolean(cloudName && apiKey && apiSecret);

if (useCloudinary && !hasCloudinaryUrl) {
  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true });
}

export const storageMode: 'cloudinary' | 'local' = useCloudinary ? 'cloudinary' : 'local';
export const uploadDir = path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads');

export interface UploadedImage {
  url: string;
  publicId: string | null;
}

export async function uploadImage(buffer: Buffer, mimetype: string): Promise<UploadedImage> {
  if (useCloudinary) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: 'sareeflow', resource_type: 'image' },
        (error, result) => {
          if (error || !result) {
            reject(new Error('Cloud image upload failed. Check the Cloudinary settings.'));
            return;
          }
          resolve({ url: result.secure_url, publicId: result.public_id });
        },
      );
      stream.end(buffer);
    });
  }

  const ext = mimetype === 'image/png' ? 'png' : mimetype === 'image/webp' ? 'webp' : 'jpg';
  const name = `${crypto.randomUUID()}.${ext}`;
  await fs.mkdir(uploadDir, { recursive: true });
  await fs.writeFile(path.join(uploadDir, name), buffer);
  return { url: `/uploads/${name}`, publicId: null };
}

export async function deleteImage(url: string, publicId: string | null): Promise<void> {
  if (publicId && useCloudinary) {
    await cloudinary.uploader.destroy(publicId).catch(() => undefined);
    return;
  }
  if (url.startsWith('/uploads/')) {
    const file = path.join(uploadDir, path.basename(url));
    await fs.unlink(file).catch(() => undefined);
  }
}
