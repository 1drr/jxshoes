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
 * Response shapes match the media page's contract (the admin
 * media page depends on them); `previewUrl`/`directUrl` now point at
 * /media/<key>.
 */
import { getServerD1 } from "@/server/d1/client";
import { d1CatalogRepository } from "@/server/repositories/d1/catalog";
import { d1MediaRepository, getR2, mediaPublicUrl } from "@/server/repositories/d1/media";
import { hasApiHeader, jsonWithAuth, requireAdmin } from "@/server/auth/guard";
import type { R2Bucket } from "@cloudflare/workers-types";
import { validateUpload, contentHashKey } from "@/server/media/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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

    const bytes = new Uint8Array(await file.arrayBuffer());
    const verdict = validateUpload(file.type, file.size, bytes);
    if (!verdict.ok) return jsonWithAuth({ error: verdict.error }, { status: verdict.status });
    const { mime, ext } = verdict;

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
