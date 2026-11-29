import { Garment } from '../models/catalog.models';

const SAFE_RELATIVE_IMAGE_PATTERN = /^images\/[a-zA-Z0-9/_-]+\.(jpg|jpeg|png|webp|gif)$/;
const SAFE_DATA_IMAGE_PATTERN = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=\s]+$/;
const SAFE_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

/**
 * Strips control characters, zero-width spoofing chars, and HTML angle brackets
 * to keep user-entered metadata clean and strictly bounded in length.
 */
export function sanitizePlainText(value: string, maxLength: number): string {
  return value
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200D\uFEFF]/g, '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Allows ONLY local catalog image paths or strict raster image base64 data URLs.
 * Explicitly blocks javascript:, data:text/html, external URLs, and image/svg+xml
 * (SVGs can execute embedded JavaScript).
 */
export function isSafeImageSource(url: string): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.length === 0 || trimmed.length > 8_000_000) return false;
  return SAFE_RELATIVE_IMAGE_PATTERN.test(trimmed) || SAFE_DATA_IMAGE_PATTERN.test(trimmed);
}

export function isSafeSlug(slug: string): boolean {
  return typeof slug === 'string' && slug.length > 0 && slug.length <= 160 && SAFE_SLUG_PATTERN.test(slug);
}

export function isAllowedImageMime(mimeType: string): boolean {
  return ALLOWED_MIME_TYPES.has(mimeType.toLowerCase());
}

/**
 * Validates binary magic bytes of an uploaded file (PNG, JPEG, GIF, WebP) so
 * renamed HTML/SVG/executable files cannot bypass MIME type checks.
 */
export async function hasValidImageMagicBytes(file: File): Promise<boolean> {
  if (!isAllowedImageMime(file.type)) {
    return false;
  }

  try {
    const buffer = await file.slice(0, 12).arrayBuffer();
    const bytes = new Uint8Array(buffer);
    if (bytes.length < 4) return false;

    // PNG: 89 50 4E 47
    const isPng =
      bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
    // JPEG: FF D8 FF
    const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    // GIF: 47 49 46 38
    const isGif =
      bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38;
    // WebP: RIFF....WEBP
    const isWebp =
      bytes.length >= 12 &&
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50;

    return isPng || isJpeg || isGif || isWebp;
  } catch {
    return false;
  }
}

/**
 * Defensive schema check for garments hydrated from localStorage so tampered
 * storage payloads cannot inject malicious image URIs or break rendering.
 */
export function isValidStoredGarment(value: unknown): value is Garment {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;

  if (
    typeof record['id'] !== 'string' ||
    typeof record['code'] !== 'string' ||
    typeof record['slug'] !== 'string' ||
    !isSafeSlug(record['slug']) ||
    (record['section'] !== 'opciones' && record['section'] !== 'creadas') ||
    typeof record['name'] !== 'string' ||
    typeof record['subtitle'] !== 'string' ||
    typeof record['category'] !== 'string' ||
    typeof record['year'] !== 'number' ||
    !Array.isArray(record['images'])
  ) {
    return false;
  }

  return record['images'].every(
    (img) =>
      img &&
      typeof img === 'object' &&
      typeof (img as Record<string, unknown>)['url'] === 'string' &&
      isSafeImageSource((img as Record<string, unknown>)['url'] as string),
  );
}
