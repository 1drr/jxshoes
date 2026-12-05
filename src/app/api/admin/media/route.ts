/**
 * /api/admin/media — R2 media library (admin only; G2-5).
 *
 * Uploads: multipart file + folder (products|categories|media). The stored
 * key is CONTENT-HASH addressed (`<folder>/<sha256-16>.<ext>`) so the public
 * /media/* route can serve objects with immutable caching. MIME + size caps
 * match the engine contract: images ≤10MB (png/jpeg/webp/gif/avif), videos
 * ≤20MB (mp4/webm/mov/mkv); magic bytes are sniffed — the declared type is
 * never trusted alone.
 *
 * Response shapes are unchanged from the Cloudinary-era route (the admin
 * media page depends on them); `previewUrl`/`directUrl` now point at
 * /media/<key>.
 */
import { getServerD1 } from "@/server/d1/client";
import { d1CatalogRepository } from "@/server/repositories/d1/catalog";
import { d1MediaRepository, getR2, mediaPublicUrl } from "@/server/repositories/d1/media";
import { hasApiHeader, jsonWithAuth, requireAdmin } from "@/server/auth/guard";
import { sha256Hex } from "@/server/repositories/util";
import type { R2Bucket } from "@cloudflare/workers-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const IMAGE_MAX_BYTES = 10 * 1024 * 1024;
const VIDEO_MAX_BYTES = 20 * 1024 * 1024;

const IMAGE_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};
const VIDEO_TYPES: Record<string, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
  "video/x-matroska": "mkv",
};

/** Magic-byte sniffing: never trust the declared MIME alone. */
function sniff(buf: Uint8Array): string | null {
  const starts = (sig: number[], off = 0) => sig.every((b, i) => buf[off + i] === b);
  if (buf.length >= 8 && starts([0x89, 0x50, 0x4e, 0x47])) return "image/png";
  if (buf.length >= 3 && starts([0xff, 0xd8, 0xff])) return "image/jpeg";
  if (buf.length >= 12 && starts([0x47, 0x49, 0x46, 0x38])) return "image/gif";
  if (buf.length >= 12 && starts([0x52, 0x49, 0x46, 0x46]) && starts([0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  if (buf.length >= 12 && starts([0x66, 0x74, 0x79, 0x70], 4)) return "video/mp4";
  if (buf.length >= 4 && starts([0x1a, 0x45, 0xdf, 0xa3])) return "video/x-matroska";
  return null;
}

const FOLDERS = new Set(["products", "categories", "media"]);

export async function GET(req: Request): Promise<Response> {
  const ctx = await requireAdmin(req);
  if (!ctx.ok || !ctx.session) return jsonWithAuth({ error: ctx.error }, { status: ctx.status });
  const db = getServerD1();
  const bucket = getR2();
  if (!db || !bucket) return jsonWithAuth({ error: "Media backend unavailable." }, { status: 503 });
  const url = new URL(req.url);

  // HTTP-repository projections.
  const list = url.searchParams.get("list");
  if (list) {
    return jsonWithAuth(await d1MediaRepository().listStorage(Number(list) || 2000), { status: 200 }, ctx);
  }
  const one = url.searchParams.get("url");
  if (one) return jsonWithAuth({ url: mediaPublicUrl(one) }, { status: 200 }, ctx);
  if (url.searchParams.get("usage")) {
    return jsonWithAuth(await d1CatalogRepository(db).listMediaUsage(), { status: 200 }, ctx);
  }

  // Media-page shape: assets + usage counts (no public listing — admin only).
  try {
    const [assets, usageInfo] = await Promise.all([
      d1MediaRepository().listStorage(500),
      d1CatalogRepository(db).listMediaUsage(),
    ]);
    const usedUrls: string[] = [];
    usageInfo.productImages.forEach((u) => u && usedUrls.push(u));
    usageInfo.categoryImages.forEach((u) => u && usedUrls.push(u));
    const out = assets.map((a) => ({
      name: a.name,
      size: a.size,
      type: guessType(a.name),
      createdAt: 0,
      previewUrl: mediaPublicUrl(a.name),
      directUrl: mediaPublicUrl(a.name),
    }));
    const usage: Record<string, number> = {};
    out.forEach((a) => {
      usage[a.name] = usedUrls.filter((u) => u.includes(a.name)).length;
    });
    return jsonWithAuth({ assets: out, usage, demo: false }, { status: 200 }, ctx);
  } catch (e) {
    return jsonWithAuth({ error: (e as Error).message }, { status: 502 });
  }
}

export async function POST(req: Request): Promise<Response> {
  if (!hasApiHeader(req)) return jsonWithAuth({ error: "Missing API header." }, { status: 403 });
  const ctx = await requireAdmin(req);
  if (!ctx.ok || !ctx.session) return jsonWithAuth({ error: ctx.error }, { status: ctx.status });
  const bucket = getR2();
  if (!bucket) return jsonWithAuth({ error: "Media backend unavailable." }, { status: 503 });

  const contentType = req.headers.get("content-type") ?? "";
  // JSON mode (HTTP repository): URL mapping / removal.
  if (contentType.includes("application/json")) {
    const body = (await req.json().catch(() => ({}))) as { mode?: string; paths?: string[] };
    if (body.mode === "urls") {
      const urls = (body.paths ?? []).map((p) => [p, mediaPublicUrl(p)] as [string, string]);
      return jsonWithAuth({ urls }, { status: 200 }, ctx);
    }
    if (body.mode === "remove") {
      await d1MediaRepository().removeStorage(body.paths ?? []);
      return jsonWithAuth({ deleted: (body.paths ?? []).length }, { status: 200 }, ctx);
    }
    return jsonWithAuth({ error: "Unknown mode." }, { status: 400 });
  }

  // Multipart upload (media page + product/category photo editors).
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return jsonWithAuth({ error: "Missing file field." }, { status: 400 });
    const folderRaw = String(form.get("folder") ?? "media");
    const folder = FOLDERS.has(folderRaw) ? folderRaw : "media";

    const declared = file.type;
    const isVideo = declared.startsWith("video/");
    const maxBytes = isVideo ? VIDEO_MAX_BYTES : IMAGE_MAX_BYTES;
    if (file.size > maxBytes) {
      return jsonWithAuth(
        { error: `File exceeds the ${Math.round(maxBytes / (1024 * 1024))}MB limit.` },
        { status: 413 },
      );
    }
    if (file.size === 0) return jsonWithAuth({ error: "Empty file." }, { status: 400 });

    const bytes = new Uint8Array(await file.arrayBuffer());
    const sniffed = sniff(bytes);
    // Video container signatures: ftyp brand box covers MP4 + MOV; EBML
    // covers WebM + MKV.
    const videoSignatures = new Set(["video/mp4", "video/x-matroska"]);
    let mime: string;
    let ext: string;
    if (isVideo) {
      if (!VIDEO_TYPES[declared]) {
        return jsonWithAuth({ error: "Unsupported video type. Use MP4, WebM or MOV." }, { status: 415 });
      }
      if (!sniffed || !videoSignatures.has(sniffed)) {
        return jsonWithAuth({ error: "File content is not a recognized video container." }, { status: 415 });
      }
      mime = declared;
      ext = VIDEO_TYPES[declared];
    } else {
      if (!IMAGE_TYPES[declared]) {
        return jsonWithAuth(
          { error: "Unsupported image type. Use PNG, JPEG, WebP, GIF or AVIF." },
          { status: 415 },
        );
      }
      // Positive signature required: content must sniff as the declared
      // image type (a text file renamed .png is rejected).
      if (sniffed !== declared) {
        return jsonWithAuth({ error: "File content does not match its type." }, { status: 415 });
      }
      mime = declared;
      ext = IMAGE_TYPES[declared];
    }

    // Content-hash filename (full file digest) → immutable public URL.
    const digest = await crypto.subtle.digest("SHA-256", bytes as unknown as BufferSource);
    const hash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
    const key = `${folder}/${hash}.${ext}`;
    await bucket.put(key, bytes as unknown as ArrayBuffer, {
      httpMetadata: { contentType: mime, cacheControl: "public, max-age=31536000, immutable" },
      customMetadata: { originalName: file.name.slice(0, 200), size: String(file.size) },
    });
    const publicUrl = mediaPublicUrl(key);
    return jsonWithAuth(
      {
        asset: {
          name: key,
          folder,
          size: file.size,
          type: mime,
          createdAt: Math.floor(Date.now() / 1000),
          previewUrl: publicUrl,
          directUrl: publicUrl,
        },
      },
      { status: 201 },
      ctx,
    );
  } catch (e) {
    console.error("[admin/media POST]", e);
    return jsonWithAuth({ error: (e as Error).message }, { status: 502 });
  }
}

export async function DELETE(req: Request): Promise<Response> {
  if (!hasApiHeader(req)) return jsonWithAuth({ error: "Missing API header." }, { status: 403 });
  const ctx = await requireAdmin(req);
  if (!ctx.ok || !ctx.session) return jsonWithAuth({ error: ctx.error }, { status: ctx.status });
  const bucket = getR2();
  if (!bucket) return jsonWithAuth({ error: "Media backend unavailable." }, { status: 503 });
  const body = (await req.json().catch(() => null)) as { ids?: unknown } | null;
  const ids: unknown = body?.ids;
  if (!Array.isArray(ids) || ids.length === 0 || !ids.every((i) => typeof i === "string")) {
    return jsonWithAuth({ error: "Provide ids: string[] of media keys." }, { status: 400 });
  }
  await (bucket as R2Bucket).delete(ids as string[]);
  return jsonWithAuth({ deleted: ids.length }, { status: 200 }, ctx);
}

function guessType(name: string): string {
  const ext = name.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "png":
    case "jpg":
    case "webp":
    case "gif":
    case "avif":
      return `image/${ext === "jpg" ? "jpeg" : ext}`;
    case "mp4":
    case "webm":
    case "mov":
    case "mkv":
      return `video/${ext === "mov" ? "quicktime" : ext === "mkv" ? "x-matroska" : ext}`;
    default:
      return "application/octet-stream";
  }
}
