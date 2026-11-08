import { MAX_UPLOAD_BYTES, type AcceptedImageMimeType } from '@studio/shared-types';
import { Errors } from '../errors.js';

export interface InspectedImage {
  mimeType: AcceptedImageMimeType;
  width: number;
  height: number;
  sizeBytes: number;
}

/**
 * Verifies binary magic signatures and parses pixel dimensions directly from image headers
 * (`image/png`, `image/jpeg`, `image/webp`, `image/gif`).
 *
 * Rejects spoofed `Content-Type` headers (e.g. SVG/HTML/executable renamed `.png`) and
 * payloads exceeding `MAX_UPLOAD_BYTES` (10 MB).
 */
export function inspectImageBytes(bytes: Uint8Array): InspectedImage {
  const sizeBytes = bytes.byteLength;
  if (sizeBytes === 0) {
    throw Errors.badRequest('Uploaded image file is empty.');
  }
  if (sizeBytes > MAX_UPLOAD_BYTES) {
    throw Errors.payloadTooLarge(
      `Image exceeds the maximum allowed upload size of ${Math.floor(MAX_UPLOAD_BYTES / (1024 * 1024))} MB.`,
    );
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  // 1. PNG: 89 50 4E 47 0D 0A 1A 0A + IHDR at 12..15
  if (
    sizeBytes >= 24 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a &&
    bytes[12] === 0x49 &&
    bytes[13] === 0x48 &&
    bytes[14] === 0x44 &&
    bytes[15] === 0x52
  ) {
    const width = view.getUint32(16, false);
    const height = view.getUint32(20, false);
    if (width > 0 && height > 0) {
      return { mimeType: 'image/png', width, height, sizeBytes };
    }
  }

  // 2. GIF: "GIF87a" or "GIF89a"
  if (
    sizeBytes >= 10 &&
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  ) {
    const width = view.getUint16(6, true);
    const height = view.getUint16(8, true);
    if (width > 0 && height > 0) {
      return { mimeType: 'image/gif', width, height, sizeBytes };
    }
  }

  // 3. WebP: "RIFF" .... "WEBP"
  if (
    sizeBytes >= 30 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    const chunk = String.fromCharCode(
      bytes[12] ?? 0,
      bytes[13] ?? 0,
      bytes[14] ?? 0,
      bytes[15] ?? 0,
    );

    if (chunk === 'VP8X') {
      const width = 1 + ((bytes[24] ?? 0) | ((bytes[25] ?? 0) << 8) | ((bytes[26] ?? 0) << 16));
      const height = 1 + ((bytes[27] ?? 0) | ((bytes[28] ?? 0) << 8) | ((bytes[29] ?? 0) << 16));
      if (width > 0 && height > 0) {
        return { mimeType: 'image/webp', width, height, sizeBytes };
      }
    } else if (chunk === 'VP8 ' && bytes[23] === 0x9d && bytes[24] === 0x01 && bytes[25] === 0x2a) {
      const width = view.getUint16(26, true) & 0x3fff;
      const height = view.getUint16(28, true) & 0x3fff;
      if (width > 0 && height > 0) {
        return { mimeType: 'image/webp', width, height, sizeBytes };
      }
    } else if (chunk === 'VP8L' && bytes[20] === 0x2f) {
      const b1 = bytes[21] ?? 0;
      const b2 = bytes[22] ?? 0;
      const b3 = bytes[23] ?? 0;
      const b4 = bytes[24] ?? 0;
      const width = 1 + (((b2 & 0x3f) << 8) | b1);
      const height = 1 + (((b4 & 0x0f) << 10) | (b3 << 2) | ((b2 & 0xc0) >> 6));
      if (width > 0 && height > 0) {
        return { mimeType: 'image/webp', width, height, sizeBytes };
      }
    }
  }

  // 4. JPEG: FF D8 FF ... walk segments until SOF marker
  if (sizeBytes >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    let offset = 2;
    while (offset + 4 <= sizeBytes) {
      if (bytes[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      while (offset < sizeBytes && bytes[offset] === 0xff) {
        offset += 1;
      }
      const marker = bytes[offset];
      offset += 1;
      if (marker === undefined || marker === 0xd9 || marker === 0xda) {
        break;
      }
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
        continue;
      }
      if (offset + 2 > sizeBytes) {
        break;
      }
      const segmentLength = view.getUint16(offset, false);
      if (segmentLength < 2 || offset + segmentLength > sizeBytes) {
        break;
      }

      const isSof =
        marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
      if (isSof && offset + 7 <= sizeBytes) {
        const height = view.getUint16(offset + 3, false);
        const width = view.getUint16(offset + 5, false);
        if (width > 0 && height > 0) {
          return { mimeType: 'image/jpeg', width, height, sizeBytes };
        }
      }
      offset += segmentLength;
    }
  }

  throw Errors.unsupportedMediaType(
    'Unsupported or corrupted image file. Allowed formats: JPEG, PNG, WebP, and GIF.',
  );
}
