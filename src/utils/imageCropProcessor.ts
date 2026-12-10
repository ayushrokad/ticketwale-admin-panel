import type { Area } from 'react-easy-crop';
import type { ImageCropConfig } from '../constants/imageCropPresets';

export interface CropOutputResult {
  file: File;
  previewUrl: string;
  width: number;
  height: number;
  mimeType: string;
}

export interface FileValidationResult {
  valid: boolean;
  error?: string;
}

export function inferImageMimeType(file: Pick<File, 'name' | 'type'>): string {
  if (file.type) return file.type.toLowerCase();
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'gif') return 'image/gif';
  if (ext === 'svg') return 'image/svg+xml';
  return '';
}

export function validateImageFile(
  file: Pick<File, 'name' | 'type' | 'size'>,
  config: Pick<ImageCropConfig, 'acceptedMimeTypes' | 'maxFileSizeBytes'>
): FileValidationResult {
  const detectedType = inferImageMimeType(file);
  if (!config.acceptedMimeTypes.includes(detectedType)) {
    const allowedLabels = config.acceptedMimeTypes
      .map((t) => t.replace('image/', '').toUpperCase().replace('JPEG', 'JPG'))
      .join(', ');
    return {
      valid: false,
      error: `Unsupported image format. Only ${allowedLabels} images are supported.`,
    };
  }
  if (file.size <= 0) {
    return { valid: false, error: 'Selected image file appears empty.' };
  }
  if (file.size > config.maxFileSizeBytes) {
    const maxMb = Math.round((config.maxFileSizeBytes / (1024 * 1024)) * 10) / 10;
    return {
      valid: false,
      error: `Selected image exceeds the ${maxMb} MB maximum file size limit.`,
    };
  }
  return { valid: true };
}

export function revokeObjectUrlSafely(url?: string | null) {
  if (url && url.startsWith('blob:') && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
    URL.revokeObjectURL(url);
  }
}

export function computeRotatedBoundingBox(width: number, height: number, rotationDeg: number) {
  const rotRad = (rotationDeg * Math.PI) / 180;
  return {
    width: Math.abs(Math.cos(rotRad) * width) + Math.abs(Math.sin(rotRad) * height),
    height: Math.abs(Math.sin(rotRad) * width) + Math.abs(Math.cos(rotRad) * height),
  };
}

export function computeOutputDimensions(
  cropWidth: number,
  cropHeight: number,
  maxWidth: number,
  maxHeight: number
): { width: number; height: number } {
  const safeW = Math.max(1, Math.round(cropWidth));
  const safeH = Math.max(1, Math.round(cropHeight));
  const scale = Math.min(1, maxWidth / safeW, maxHeight / safeH);
  return {
    width: Math.max(1, Math.round(safeW * scale)),
    height: Math.max(1, Math.round(safeH * scale)),
  };
}

export function resolveOutputFormat(sourceMimeType: string): { mimeType: string; extension: string } {
  if (sourceMimeType === 'image/png') {
    return { mimeType: 'image/png', extension: 'png' };
  }
  if (sourceMimeType === 'image/webp') {
    return { mimeType: 'image/webp', extension: 'webp' };
  }
  return { mimeType: 'image/jpeg', extension: 'jpg' };
}

function buildCroppedFileName(originalName: string, extension: string): string {
  const base = originalName.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || 'ticketwale-image';
  return `${base}-cropped.${extension}`;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unable to decode the selected image for cropping.'));
    img.src = src;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to generate cropped image output.'));
          return;
        }
        resolve(blob);
      },
      mimeType,
      mimeType === 'image/png' ? undefined : quality
    );
  });
}

/**
 * Generates an oriented, high-quality cropped File + blob preview URL from the selected image source.
 * Preserves PNG/WebP transparency and avoids upscaling or distortion.
 */
export async function generateCroppedImageFile(params: {
  imageSrc: string;
  pixelCrop: Area;
  rotation?: number;
  sourceFile: File;
  config: ImageCropConfig;
}): Promise<CropOutputResult> {
  const { imageSrc, pixelCrop, rotation = 0, sourceFile, config } = params;
  const image = await loadImageElement(imageSrc);

  const rotCanvas = document.createElement('canvas');
  const rotCtx = rotCanvas.getContext('2d');
  if (!rotCtx) {
    throw new Error('Browser canvas rendering context is unavailable.');
  }

  const { width: bBoxWidth, height: bBoxHeight } = computeRotatedBoundingBox(
    image.naturalWidth || image.width,
    image.naturalHeight || image.height,
    rotation
  );

  rotCanvas.width = Math.max(1, Math.round(bBoxWidth));
  rotCanvas.height = Math.max(1, Math.round(bBoxHeight));

  rotCtx.translate(rotCanvas.width / 2, rotCanvas.height / 2);
  rotCtx.rotate((rotation * Math.PI) / 180);
  rotCtx.translate(-(image.naturalWidth || image.width) / 2, -(image.naturalHeight || image.height) / 2);
  rotCtx.drawImage(image, 0, 0);

  const cropX = Math.max(0, Math.round(pixelCrop.x));
  const cropY = Math.max(0, Math.round(pixelCrop.y));
  const cropW = Math.max(1, Math.round(pixelCrop.width));
  const cropH = Math.max(1, Math.round(pixelCrop.height));

  const targetSize = computeOutputDimensions(
    cropW,
    cropH,
    config.maxOutputWidth,
    config.maxOutputHeight
  );

  const outCanvas = document.createElement('canvas');
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) {
    throw new Error('Browser output canvas context is unavailable.');
  }

  outCanvas.width = targetSize.width;
  outCanvas.height = targetSize.height;
  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = 'high';

  outCtx.drawImage(
    rotCanvas,
    cropX,
    cropY,
    cropW,
    cropH,
    0,
    0,
    targetSize.width,
    targetSize.height
  );

  const initialFormat = resolveOutputFormat(inferImageMimeType(sourceFile));
  let blob = await canvasToBlob(outCanvas, initialFormat.mimeType, config.quality);
  let finalMime = initialFormat.mimeType;
  let finalExt = initialFormat.extension;

  // If a lossless PNG crop exceeds upload size ceiling, re-encode cleanly as high-quality WebP so upload remains sharp and accepted
  if (blob.size > config.maxFileSizeBytes && initialFormat.mimeType === 'image/png') {
    const webpBlob = await canvasToBlob(outCanvas, 'image/webp', 0.92);
    if (webpBlob.size <= config.maxFileSizeBytes) {
      blob = webpBlob;
      finalMime = 'image/webp';
      finalExt = 'webp';
    }
  }

  // Fallback progressive quality step only if still over size limit
  if (blob.size > config.maxFileSizeBytes) {
    const smallerBlob = await canvasToBlob(outCanvas, finalMime === 'image/png' ? 'image/webp' : finalMime, 0.82);
    if (smallerBlob.size <= config.maxFileSizeBytes) {
      blob = smallerBlob;
      if (finalMime === 'image/png') {
        finalMime = 'image/webp';
        finalExt = 'webp';
      }
    } else {
      const maxMb = Math.round((config.maxFileSizeBytes / (1024 * 1024)) * 10) / 10;
      throw new Error(`Cropped image size exceeds the ${maxMb} MB limit. Select a smaller crop region or compressed source.`);
    }
  }

  const croppedFile = new File([blob], buildCroppedFileName(sourceFile.name, finalExt), {
    type: finalMime,
    lastModified: Date.now(),
  });
  const previewUrl = URL.createObjectURL(croppedFile);

  return {
    file: croppedFile,
    previewUrl,
    width: targetSize.width,
    height: targetSize.height,
    mimeType: finalMime,
  };
}
