/**
 * Client-side adaptive image compressor.
 * Compresses any uploaded image (regardless of original resolution or file size)
 * cleanly under `maxBytes` (default ~98 KB, strictly <= 100 KB) in high-clarity WebP format
 * before uploading to Cloudinary so storage stays small without sacrificing visual sharpness.
 */

export const MAX_UPLOAD_IMAGE_BYTES = 98 * 1024; // 100,352 bytes (strictly under 100 KB)

export interface CompressedImageResult {
  file: File;
  originalBytes: number;
  compressedBytes: number;
  width: number;
  height: number;
  format: 'webp' | 'jpeg';
}

interface DecodedSource {
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  cleanup: () => void;
}

async function decodeImageSource(file: File): Promise<DecodedSource> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
        cleanup: () => bitmap.close()
      };
    } catch {
      // Fallback to HTMLImageElement below
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image file'));
      el.src = objectUrl;
    });
    return {
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
      cleanup: () => URL.revokeObjectURL(objectUrl)
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

function sanitizeBaseName(filename: string): string {
  const withoutExt = filename.replace(/\.[^.]+$/, '');
  const clean = withoutExt
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return clean || 'image';
}

export async function compressImageUnderLimit(
  file: File,
  maxBytes: number = MAX_UPLOAD_IMAGE_BYTES
): Promise<CompressedImageResult> {
  const source = await decodeImageSource(file);
  const origW = Math.max(1, source.width);
  const origH = Math.max(1, source.height);
  const naturalMaxEdge = Math.max(origW, origH);

  // If the uploaded file is already within maxBytes and in a modern web image format,
  // return it untouched to preserve exact uploaded pixel dimensions and clarity.
  const passthroughTypes = new Set(['image/webp', 'image/jpeg', 'image/png']);
  if (file.size <= maxBytes && passthroughTypes.has(file.type)) {
    source.cleanup();
    return {
      file,
      originalBytes: file.size,
      compressedBytes: file.size,
      width: origW,
      height: origH,
      format: file.type === 'image/webp' ? 'webp' : 'jpeg'
    };
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    source.cleanup();
    throw new Error('Canvas 2D context unavailable for image compression');
  }

  try {
    // Check whether this browser supports encoding WebP via canvas.toBlob
    canvas.width = 4;
    canvas.height = 4;
    const probeWebp = await canvasToBlob(canvas, 'image/webp', 0.8);
    const useWebp = !!probeWebp && probeWebp.type === 'image/webp';
    const mimeType = useWebp ? 'image/webp' : 'image/jpeg';
    const ext: 'webp' | 'jpeg' = useWebp ? 'webp' : 'jpeg';

    const drawScaled = (maxEdge: number): { w: number; h: number } => {
      const scale = naturalMaxEdge > maxEdge ? maxEdge / naturalMaxEdge : 1;
      const w = Math.max(1, Math.round(origW * scale));
      const h = Math.max(1, Math.round(origH * scale));
      canvas.width = w;
      canvas.height = h;
      ctx.clearRect(0, 0, w, h);
      if (!useWebp) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      source.draw(ctx, w, h);
      return { w, h };
    };

    const dimensionTiers = [1600, 1280, 1120, 960, 840, 720, 620, 520, 440, 360, 280, 200];
    let bestBlob: Blob | null = null;
    let bestW = origW;
    let bestH = origH;

    for (const tier of dimensionTiers) {
      if (tier > naturalMaxEdge && tier !== dimensionTiers[0] && bestBlob) {
        continue;
      }
      const targetMax = Math.min(tier, naturalMaxEdge);
      const { w, h } = drawScaled(targetMax);

      // 1. Try crisp high quality first (0.88)
      const highBlob = await canvasToBlob(canvas, mimeType, 0.88);
      if (highBlob && highBlob.size <= maxBytes) {
        bestBlob = highBlob;
        bestW = w;
        bestH = h;
        break;
      }

      // 2. Check minimum crisp quality (0.42) for this resolution before binary searching
      const lowQuality = 0.42;
      const lowBlob = await canvasToBlob(canvas, mimeType, lowQuality);
      if (!lowBlob || lowBlob.size > maxBytes) {
        // Too large even at 0.42 for this pixel size; keep smallest seen as fallback and step down resolution
        if (lowBlob && (!bestBlob || lowBlob.size < bestBlob.size)) {
          bestBlob = lowBlob;
          bestW = w;
          bestH = h;
        }
        continue;
      }

      // 3. Binary search highest quality between 0.42 and 0.88 that stays <= maxBytes
      let lo = lowQuality;
      let hi = 0.88;
      let tierBest: Blob = lowBlob;
      for (let i = 0; i < 6; i++) {
        const mid = (lo + hi) / 2;
        const candidate = await canvasToBlob(canvas, mimeType, mid);
        if (candidate && candidate.size <= maxBytes) {
          tierBest = candidate;
          lo = mid;
        } else {
          hi = mid;
        }
      }
      bestBlob = tierBest;
      bestW = w;
      bestH = h;
      break;
    }

    // Extreme fallback: keep shrinking dimensions until guaranteed <= maxBytes
    let emergencyEdge = 140;
    while ((!bestBlob || bestBlob.size > maxBytes) && emergencyEdge >= 48) {
      const { w, h } = drawScaled(emergencyEdge);
      const emergencyBlob = await canvasToBlob(canvas, mimeType, 0.25);
      if (emergencyBlob && (!bestBlob || emergencyBlob.size < bestBlob.size)) {
        bestBlob = emergencyBlob;
        bestW = w;
        bestH = h;
      }
      if (bestBlob && bestBlob.size <= maxBytes) break;
      emergencyEdge = Math.round(emergencyEdge * 0.75);
    }

    if (!bestBlob) {
      throw new Error('Image compression produced an empty result');
    }

    const finalExt = ext === 'webp' ? 'webp' : 'jpg';
    const outName = `po100_${sanitizeBaseName(file.name)}.${finalExt}`;
    const compressedFile = new File([bestBlob], outName, {
      type: mimeType,
      lastModified: Date.now()
    });

    return {
      file: compressedFile,
      originalBytes: file.size,
      compressedBytes: compressedFile.size,
      width: bestW,
      height: bestH,
      format: ext
    };
  } finally {
    source.cleanup();
  }
}
