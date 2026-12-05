/**
 * GET /media/<key> — public object route for R2 media (G2-5).
 *
 * Content-hash keys make every URL immutable → served with
 * `Cache-Control: public, max-age=31536000, immutable`. The bucket is
 * never listable: only exact keys resolve; anything else 404s. The
 * Content-Type rides the object's httpMetadata (set at upload).
 */
import { getR2 } from "@/server/repositories/d1/media";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const IMMUTABLE = "public, max-age=31536000, immutable";

export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }): Promise<Response> {
  const { key } = await params;
  const bucket = getR2();
  if (!bucket) return new Response("Media unavailable", { status: 503 });
  const objectKey = key.join("/");
  // Defense: reject path traversal / dot-segments at the route boundary.
  if (objectKey.includes("..") || objectKey.startsWith("/") || objectKey.includes("\\")) {
    return new Response("Not found", { status: 404 });
  }
  const object = await bucket.get(objectKey);
  if (!object) return new Response("Not found", { status: 404 });
  const headers = new Headers();
  headers.set("Content-Type", object.httpMetadata?.contentType ?? "application/octet-stream");
  headers.set("Cache-Control", object.httpMetadata?.cacheControl ?? IMMUTABLE);
  headers.set("ETag", `"${object.httpEtag ?? objectKey}"`);
  if (object.size != null) headers.set("Content-Length", String(object.size));
  return new Response(object.body as unknown as ReadableStream, { status: 200, headers });
}

export async function HEAD(_req: Request, ctx: { params: Promise<{ key: string[] }> }): Promise<Response> {
  const { key } = await ctx.params;
  const bucket = getR2();
  if (!bucket) return new Response(null, { status: 503 });
  const objectKey = key.join("/");
  if (objectKey.includes("..")) return new Response(null, { status: 404 });
  const object = await bucket.head(objectKey);
  if (!object) return new Response(null, { status: 404 });
  const headers = new Headers();
  headers.set("Content-Type", object.httpMetadata?.contentType ?? "application/octet-stream");
  headers.set("Cache-Control", IMMUTABLE);
  return new Response(null, { status: 200, headers });
}
