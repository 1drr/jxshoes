/**
 * G2 media validation tests — MIME sniffing, size caps, content-hash keys
 * (ENGINE_SPEC §4: admin-only upload with identical caps; §16 R2 mapping).
 */
import { describe, expect, it } from "vitest";
import { validateUpload, sniff, contentHashKey, IMAGE_MAX_BYTES, VIDEO_MAX_BYTES } from "@/server/media/validation";

const pngBytes = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);
const jpegBytes = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const textBytes = new TextEncoder().encode("not an image at all");
const mp4Bytes = Uint8Array.from([0, 0, 0, 0x20, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d]);

describe("sniff (magic bytes)", () => {
  it("recognizes PNG, JPEG, MP4 and returns null for unknown content", () => {
    expect(sniff(pngBytes)).toBe("image/png");
    expect(sniff(jpegBytes)).toBe("image/jpeg");
    expect(sniff(mp4Bytes)).toBe("video/mp4");
    expect(sniff(textBytes)).toBeNull();
  });
});

describe("validateUpload", () => {
  it("accepts genuine images matching their declared type", () => {
    expect(validateUpload("image/png", pngBytes.length, pngBytes)).toMatchObject({ ok: true, ext: "png" });
  });

  it("accepts MP4 declared as quicktime (ftyp covers MOV)", () => {
    expect(validateUpload("video/quicktime", mp4Bytes.length, mp4Bytes)).toMatchObject({ ok: true, ext: "mov" });
  });

  it("rejects a text file renamed to .png (positive signature required)", () => {
    const verdict = validateUpload("image/png", textBytes.length, textBytes);
    expect(verdict).toMatchObject({ ok: false, status: 415 });
  });

  it("rejects undeclared and unsupported types", () => {
    expect(validateUpload("image/bmp", pngBytes.length, pngBytes)).toMatchObject({ ok: false, status: 415 });
    expect(validateUpload("application/pdf", pngBytes.length, pngBytes)).toMatchObject({ ok: false, status: 415 });
    expect(validateUpload("video/avi", mp4Bytes.length, mp4Bytes)).toMatchObject({ ok: false, status: 415 });
  });

  it("enforces the engine size caps (10MB image / 20MB video)", () => {
    expect(validateUpload("image/png", IMAGE_MAX_BYTES + 1, pngBytes)).toMatchObject({ ok: false, status: 413 });
    expect(validateUpload("video/mp4", VIDEO_MAX_BYTES + 1, mp4Bytes)).toMatchObject({ ok: false, status: 413 });
    expect(validateUpload("image/png", 0, new Uint8Array())).toMatchObject({ ok: false, status: 400 });
  });
});

describe("contentHashKey", () => {
  it("derives stable, ext-suffixed keys from the file digest", async () => {
    const k1 = await contentHashKey(pngBytes, "products", "png");
    const k2 = await contentHashKey(pngBytes, "products", "png");
    expect(k1).toMatch(/^products\/[0-9a-f]{32}\.png$/);
    expect(k1).toBe(k2); // same content → same key (immutable URL)
    const k3 = await contentHashKey(new Uint8Array([...pngBytes, 9]), "products", "png");
    expect(k3).not.toBe(k1); // different content → different key (replace = new URL)
  });
});
