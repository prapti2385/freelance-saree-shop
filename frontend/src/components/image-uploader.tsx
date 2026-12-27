'use client';

import { useRef, useState } from 'react';
import { ImagePlus, UploadCloud } from 'lucide-react';
import { uploadImages, type UploadedImage } from '@/lib/api';
import { useToast } from '@/components/providers';
import { Spinner } from '@/components/ui';

const ALLOWED = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_BYTES = 6 * 1024 * 1024;

export interface NewImage extends UploadedImage {
  key: string;
  preview: string;
}

/**
 * Uploads selected photos to the server and returns stored URLs.
 * Shows real upload progress and validates type and size on the device first.
 */
export function ImageUploader({
  onUploaded,
  remaining,
  label = 'Add photos',
  hint = 'JPG, PNG or WebP · up to 6 MB each',
  compact = false,
}: {
  onUploaded: (images: NewImage[]) => void;
  remaining: number;
  label?: string;
  hint?: string;
  compact?: boolean;
}) {
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [count, setCount] = useState(0);

  const pick = () => {
    if (uploading) return;
    if (remaining <= 0) {
      toast.info('You have reached the maximum number of photos for this saree.');
      return;
    }
    inputRef.current?.click();
  };

  const onFiles = async (fileList: FileList | null) => {
    const files = Array.from(fileList ?? []);
    if (inputRef.current) inputRef.current.value = '';
    if (!files.length) return;

    const valid: File[] = [];
    for (const file of files) {
      if (!ALLOWED.includes(file.type)) {
        toast.error(`${file.name}: only JPG, PNG or WebP images are allowed.`);
        continue;
      }
      if (file.size > MAX_BYTES) {
        toast.error(`${file.name} is larger than 6 MB. Please choose a smaller photo.`);
        continue;
      }
      valid.push(file);
    }
    if (!valid.length) return;

    const toUpload = valid.slice(0, remaining);
    if (valid.length > remaining) {
      toast.info(`Only ${remaining} more photo${remaining === 1 ? '' : 's'} can be added. Extra photos were skipped.`);
    }

    setUploading(true);
    setProgress(0);
    setCount(toUpload.length);
    try {
      const uploaded = await uploadImages(toUpload, setProgress);
      const mapped: NewImage[] = uploaded.map((img, i) => ({
        ...img,
        key: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
        preview: URL.createObjectURL(toUpload[i]),
      }));
      onUploaded(mapped);
      toast.success(`${mapped.length} photo${mapped.length === 1 ? '' : 's'} uploaded.`);
    } catch (err) {
      toast.error((err as Error).message || 'Photo upload failed. Please try again.');
    } finally {
      setUploading(false);
      setProgress(0);
      setCount(0);
    }
  };

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        onChange={(e) => void onFiles(e.target.files)}
      />
      {compact ? (
        <button type="button" onClick={pick} disabled={uploading} className="btn-secondary btn-sm">
          {uploading ? <Spinner size={15} /> : <ImagePlus size={15} />}
          {uploading ? `Uploading ${progress}%` : label}
        </button>
      ) : (
        <button
          type="button"
          onClick={pick}
          disabled={uploading || remaining <= 0}
          className="flex min-h-[132px] w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-brand-200 bg-brand-50/50 px-4 py-5 text-center transition hover:border-brand-400 hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {uploading ? (
            <>
              <UploadCloud size={24} className="text-brand-500" />
              <span className="text-sm font-semibold text-brand-800">
                Uploading {count} photo{count === 1 ? '' : 's'}… {progress}%
              </span>
              <span className="h-1.5 w-40 overflow-hidden rounded-full bg-brand-100">
                <span className="block h-full rounded-full bg-brand-600 transition-all" style={{ width: `${progress}%` }} />
              </span>
            </>
          ) : (
            <>
              <span className="grid h-10 w-10 place-items-center rounded-full bg-white text-brand-600 shadow-sm ring-1 ring-brand-100">
                <ImagePlus size={19} />
              </span>
              <span className="text-sm font-semibold text-brand-800">{label}</span>
              <span className="text-xs text-slate-500">{hint}</span>
            </>
          )}
        </button>
      )}
    </div>
  );
}
