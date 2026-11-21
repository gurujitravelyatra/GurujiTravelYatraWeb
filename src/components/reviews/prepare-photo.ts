import { REVIEW_MESSAGES, REVIEW_PHOTO_MAX_BYTES, acceptedPhotoType } from '@/lib/review-form-rules';

/**
 * Round 6, Part 1 — shrinks a review photo in the browser before upload:
 * longest side at most 2048px, re-saved as JPEG at 0.85. A phone photo of
 * 4-12 MB becomes roughly 0.4-1 MB, so four of them send quickly on a
 * mobile connection. Re-drawing through a canvas also drops the photo's
 * EXIF data (including GPS location) — the browser applies the EXIF
 * rotation first, so the picture still stands the right way up.
 *
 * A photo the browser cannot decode (HEIC outside Safari) is sent as it is,
 * if it is under the 10 MB limit; the CRM accepts HEIC.
 */

export const PHOTO_LONGEST_SIDE = 2048;
const JPEG_QUALITY = 0.85;
/** Larger than this is refused before decoding, to keep a phone's memory safe. */
const MAX_INPUT_BYTES = 40 * 1024 * 1024;

export class PhotoProblem extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PhotoProblem';
  }
}

export interface PreparedPhoto {
  file: File;
  /** Object URL for the thumbnail; `null` when the browser cannot show this format (the picker shows a placeholder tile). */
  previewUrl: string | null;
}

function baseName(name: string): string {
  const dot = name.lastIndexOf('.');
  return (dot > 0 ? name.slice(0, dot) : name) || 'photo';
}

async function decode(file: File): Promise<ImageBitmap | null> {
  if (typeof createImageBitmap !== 'function') return null;
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    return null;
  }
}

function canvasToJpeg(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/jpeg', JPEG_QUALITY));
}

export async function preparePhoto(file: File): Promise<PreparedPhoto> {
  const label = `"${file.name}"`;
  const type = acceptedPhotoType(file);
  if (!type) throw new PhotoProblem(`${label} ${REVIEW_MESSAGES.photoType}`);
  if (file.size > MAX_INPUT_BYTES) throw new PhotoProblem(`${label} ${REVIEW_MESSAGES.photoSize}`);

  const bitmap = await decode(file);
  if (!bitmap) {
    // Not decodable here. HEIC is expected (most browsers cannot draw it); anything else is a broken file.
    if (type !== 'image/heic' && type !== 'image/heif') throw new PhotoProblem(`${label} ${REVIEW_MESSAGES.photoType}`);
    if (file.size > REVIEW_PHOTO_MAX_BYTES) throw new PhotoProblem(`${label} ${REVIEW_MESSAGES.photoSize}`);
    return { file, previewUrl: null };
  }

  const scale = Math.min(1, PHOTO_LONGEST_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  let blob: Blob | null = null;
  if (context) {
    // White under transparent PNG areas, which JPEG cannot store.
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    blob = await canvasToJpeg(canvas);
  }
  bitmap.close?.();

  // Always the re-drawn copy when there is one (it carries no location data); the original only if drawing failed.
  const shrunk = blob ? new File([blob], `${baseName(file.name)}.jpg`, { type: 'image/jpeg', lastModified: Date.now() }) : file;
  if (shrunk.size > REVIEW_PHOTO_MAX_BYTES) throw new PhotoProblem(`${label} ${REVIEW_MESSAGES.photoSize}`);

  return { file: shrunk, previewUrl: URL.createObjectURL(shrunk) };
}
