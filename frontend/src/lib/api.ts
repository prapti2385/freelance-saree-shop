export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

interface ApiOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
}

/** Fetch helper for the SareeFlow API (proxied at /api). Sends cookies and returns JSON. */
export async function api<T = unknown>(path: string, options: ApiOptions = {}): Promise<T> {
  const { method = 'GET', body, signal } = options;
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'include',
      cache: 'no-store',
      signal,
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') throw err;
    throw new ApiError(0, 'Could not reach the server. Check your internet connection and try again.');
  }

  if (res.status === 204) return undefined as T;

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const payload = (data ?? {}) as { error?: string; details?: unknown };
    throw new ApiError(res.status, payload.error || 'Something went wrong. Please try again.', payload.details);
  }
  return data as T;
}

export interface UploadedImage {
  url: string;
  publicId: string | null;
}

function uploadOne(file: File, onProgress: (fraction: number) => void): Promise<UploadedImage> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/uploads');
    xhr.withCredentials = true;
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    xhr.onload = () => {
      let data: { images?: UploadedImage[]; error?: string } = {};
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        data = {};
      }
      if (xhr.status >= 200 && xhr.status < 300 && data.images?.[0]) {
        resolve(data.images[0]);
      } else {
        reject(new ApiError(xhr.status, data.error || 'Image upload failed. Please try again.'));
      }
    };
    xhr.onerror = () => reject(new ApiError(0, 'Network error while uploading the image.'));
    const fd = new FormData();
    fd.append('images', file);
    xhr.send(fd);
  });
}

/** Uploads images one by one so each file has real progress. */
export async function uploadImages(files: File[], onProgress?: (percent: number) => void): Promise<UploadedImage[]> {
  const results: UploadedImage[] = [];
  for (let i = 0; i < files.length; i += 1) {
    const file = files[i];
    const image = await uploadOne(file, (fraction) => {
      onProgress?.(Math.round(((i + fraction) / files.length) * 100));
    });
    results.push(image);
    onProgress?.(Math.round(((i + 1) / files.length) * 100));
  }
  return results;
}

export function qs(params: Record<string, string | number | boolean | undefined | null>): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') sp.set(key, String(value));
  });
  const s = sp.toString();
  return s ? `?${s}` : '';
}
