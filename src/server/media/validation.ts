/**
 * Media upload validation (G2-5): MIME allowlists + magic-byte sniffing +
 * size caps. Shared by the admin upload route and the test suite.
 * Engine contract (ENGINE_SPEC §14): images ≤10MB (png/jpeg/webp/gif/avif),
 * videos ≤20MB (mp4/webm/mov/mkv); the declared type is never trusted alone.
 */
export const IMAGE_MAX_BYTES = 10 * 1024 * 1024;
export const VIDEO_MAX_BYTES = 20 * 1024 * 1024;

export const IMAGE_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

export const VIDEO_TYPES: Record<string, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
  "video/x-matroska": "mkv",
};

/** Magic-byte sniffing: returns the sniffed MIME or null when unknown. */
export function sniff(buf: Uint8Array): string | null {
  const starts = (sig: number[], off = 0) => sig.every((b, i) => buf[off + i] === b);
  if (buf.length >= 8 && starts([0x89, 0x50, 0x4e, 0x47])) return "image/png";
  if (buf.length >= 3 && starts([0xff, 0xd8, 0xff])) return "image/jpeg";
  if (buf.length >= 12 && starts([0x47, 0x49, 0x46, 0x38])) return "image/gif";
  if (buf.length >= 12 && starts([0x52, 0x49, 0x46, 0x46]) && starts([0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  // ftyp brand box covers MP4 + MOV; EBML covers WebM + MKV.
  if (buf.length >= 12 && starts([0x66, 0x74, 0x79, 0x70], 4)) return "video/mp4";
  if (buf.length >= 4 && starts([0x1a, 0x45, 0xdf, 0xa3])) return "video/x-matroska";
  return null;
}

export type MediaValidation =
  | { ok: true; mime: string; ext: string }
  | { ok: false; status: number; error: string };

/** Full upload validation: declared MIME + size + positive signature. */
export function validateUpload(declaredType: string, size: number, bytes: Uint8Array): MediaValidation {
  const isVideo = declaredType.startsWith("video/");
  const maxBytes = isVideo ? VIDEO_MAX_BYTES : IMAGE_MAX_BYTES;
  if (size > maxBytes) {
    return { ok: false, status: 413, error: `File exceeds the ${Math.round(maxBytes / (1024 * 1024))}MB limit.` };
  }
  if (size === 0) return { ok: false, status: 400, error: "Empty file." };
  const sniffed = sniff(bytes);
  const videoSignatures = new Set(["video/mp4", "video/x-matroska"]);
  if (isVideo) {
    if (!VIDEO_TYPES[declaredType]) {
      return { ok: false, status: 415, error: "Unsupported video type. Use MP4, WebM or MOV." };
    }
    if (!sniffed || !videoSignatures.has(sniffed)) {
      return { ok: false, status: 415, error: "File content is not a recognized video container." };
    }
    return { ok: true, mime: declaredType, ext: VIDEO_TYPES[declaredType] };
  }
  if (!IMAGE_TYPES[declaredType]) {
    return { ok: false, status: 415, error: "Unsupported image type. Use PNG, JPEG, WebP, GIF or AVIF." };
  }
  // Positive signature required: content must sniff as the declared type
  // (a text file renamed .png is rejected).
  if (sniffed !== declaredType) {
    return { ok: false, status: 415, error: "File content does not match its type." };
  }
  return { ok: true, mime: declaredType, ext: IMAGE_TYPES[declaredType] };
}

/** Content-hash object key: <folder>/<sha256-32>.<ext>. */
export async function contentHashKey(bytes: Uint8Array, folder: string, ext: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes as unknown as BufferSource);
  const hash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  return `${folder}/${hash.slice(0, 32)}.${ext}`;
}
