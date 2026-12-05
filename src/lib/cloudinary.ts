// Server-only Cloudinary helper. Uses CLOUDINARY_URL (cloudinary://key:secret@cloud).
// Runs on Cloudflare Workers via OpenNext — uses node:crypto (nodejs_compat) for SHA-1 signatures.
import { createHash } from "node:crypto";

/** Media library root folder inside the Cloudinary account. */
export const CLOUDINARY_ROOT = "jxshoes";

/** Allowed sub-folders — keeps the CDN library organized by content type. */
export const CLOUDINARY_FOLDERS = ["products", "categories", "media"] as const;
export type CloudinaryFolder = (typeof CLOUDINARY_FOLDERS)[number];

/** Validates a caller-supplied folder; falls back to "media". */
export function resolveFolder(value: unknown): CloudinaryFolder {
  return (CLOUDINARY_FOLDERS as readonly string[]).includes(String(value))
    ? (value as CloudinaryFolder)
    : "media";
}

export function folderPath(subfolder: CloudinaryFolder): string {
  return `${CLOUDINARY_ROOT}/${subfolder}`;
}

interface CloudinaryConfig {
  apiKey: string;
  apiSecret: string;
  cloudName: string;
}

function config(): CloudinaryConfig {
  const url = process.env.CLOUDINARY_URL;
  if (!url) throw new Error("CLOUDINARY_URL is not configured on the server.");
  const m = url.match(/^cloudinary:\/\/([^:]+):([^@]+)@(.+?)(?:\/.*)?$/);
  if (!m) throw new Error("CLOUDINARY_URL is malformed. Expected cloudinary://key:secret@cloud_name");
  return { apiKey: m[1], apiSecret: m[2], cloudName: m[3] };
}

/** Cloudinary signature = SHA-1(sorted param string + api_secret). */
function signParams(params: Record<string, string>, apiSecret: string): string {
  const toSign =
    Object.keys(params)
      .sort()
      .map((k) => `${k}=${params[k]}`)
      .join("&") + apiSecret;
  return createHash("sha1").update(toSign).digest("hex");
}

export interface CloudinaryAsset {
  publicId: string;
  secureUrl: string;
  bytes: number;
  format: string;
  createdAt: string;
}

/** Cloudinary asset kinds we upload — hero media may be a short muted video (MP4/WebM). */
export type AssetKind = "image" | "video";

function basicAuth({ apiKey, apiSecret }: CloudinaryConfig): string {
  // btoa is available on Workers & Node 18+
  return `Basic ${btoa(`${apiKey}:${apiSecret}`)}`;
}

/** Shared uploader for both asset kinds — signed upload under jxshoes/<subfolder>. */
async function uploadAsset(
  file: File,
  subfolder: CloudinaryFolder,
  kind: AssetKind,
): Promise<CloudinaryAsset> {
  const cfg = config();
  const folder = folderPath(subfolder);
  const timestamp = Math.floor(Date.now() / 1000).toString();
  // use_filename: keep the original (sanitized) file name so the library stays
  // recognizable; unique_filename (default true) appends a short suffix on collision.
  const sigParams = { folder, timestamp, use_filename: "true" };

  const body = new FormData();
  body.append("file", file, file.name);
  body.append("api_key", cfg.apiKey);
  body.append("timestamp", timestamp);
  body.append("folder", folder);
  body.append("use_filename", "true");
  body.append("signature", signParams(sigParams, cfg.apiSecret));

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cfg.cloudName}/${kind}/upload`, {
    method: "POST",
    body,
  });
  const data: any = await res.json().catch(() => null);
  if (!res.ok || !data?.public_id) {
    throw new Error(data?.error?.message || `Cloudinary upload failed (HTTP ${res.status})`);
  }
  return {
    publicId: data.public_id as string,
    secureUrl: data.secure_url as string,
    bytes: typeof data.bytes === "number" ? data.bytes : 0,
    format: (data.format as string) ?? (kind === "video" ? "mp4" : "jpg"),
    createdAt: (data.created_at as string) ?? new Date().toISOString(),
  };
}

/** Uploads an image under jxshoes/<subfolder>, keeping the original filename, and returns its CDN asset info. */
export async function uploadImage(file: File, subfolder: CloudinaryFolder = "media"): Promise<CloudinaryAsset> {
  return uploadAsset(file, subfolder, "image");
}

/** Uploads a short video (hero media) under jxshoes/<subfolder>. Caller enforces the ~20MB cap. */
export async function uploadVideo(file: File, subfolder: CloudinaryFolder = "media"): Promise<CloudinaryAsset> {
  return uploadAsset(file, subfolder, "video");
}

/** Lists uploaded images (newest first) from the jxshoes folder. */
export async function listImages(maxResults = 200): Promise<CloudinaryAsset[]> {
  const cfg = config();
  const url = new URL(`https://api.cloudinary.com/v1_1/${cfg.cloudName}/resources/image`);
  url.searchParams.set("max_results", String(maxResults));
  url.searchParams.set("type", "upload");
  const res = await fetch(url, { headers: { Authorization: basicAuth(cfg) } });
  const data: any = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.error?.message || `Cloudinary list failed (HTTP ${res.status})`);
  }
  return (data?.resources ?? [])
    .filter((r: any) => r.public_id?.startsWith(`${CLOUDINARY_ROOT}/`))
    .map((r: any) => ({
      publicId: r.public_id as string,
      secureUrl: r.secure_url as string,
      bytes: typeof r.bytes === "number" ? r.bytes : 0,
      format: (r.format as string) ?? "jpg",
      createdAt: (r.created_at as string) ?? "",
    }));
}

/** Permanently deletes an asset by public id — tries image first, then video (kind is not encoded in the id). */
export async function destroyImage(publicId: string): Promise<void> {
  const cfg = config();
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const sigParams = { public_id: publicId, timestamp };

  const destroyVia = async (kind: AssetKind) => {
    const body = new FormData();
    body.append("api_key", cfg.apiKey);
    body.append("timestamp", timestamp);
    body.append("public_id", publicId);
    body.append("signature", signParams(sigParams, cfg.apiSecret));
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cfg.cloudName}/${kind}/destroy`, {
      method: "POST",
      body,
    });
    const data: any = await res.json().catch(() => null);
    return { ok: res.ok, result: (data?.result as string) ?? "", message: data?.error?.message as string | undefined };
  };

  const first = await destroyVia("image");
  if (first.result === "not found") {
    // Could be a video asset — retry against the video endpoint.
    const second = await destroyVia("video");
    if (second.result !== "ok" && second.result !== "not found") {
      throw new Error(second.message || `Cloudinary destroy failed (${second.result})`);
    }
    return;
  }
  if (!first.ok || (first.result && first.result !== "ok")) {
    throw new Error(first.message || `Cloudinary destroy failed (${first.result || "HTTP error"})`);
  }
}

/** True when the server has what it needs to talk to Cloudinary. */
export function isCloudinaryConfigured(): boolean {
  try {
    config();
    return true;
  } catch {
    return false;
  }
}
