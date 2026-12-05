import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  uploadImage,
  uploadVideo,
  listImages,
  destroyImage,
  isCloudinaryConfigured,
  resolveFolder,
  folderPath,
} from "@/lib/cloudinary";

/** Video uploads get a larger cap (short muted hero loops); images keep the 10MB limit. */
const IMAGE_MAX_BYTES = 10 * 1024 * 1024;
const VIDEO_MAX_BYTES = 20 * 1024 * 1024;

type Guard =
  | { ok: true }
  | { ok: false; status: number; error: string };

/** Verifies the caller holds a valid Supabase session with the admin role. */
async function requireAdmin(req: Request): Promise<Guard> {
  if (!isCloudinaryConfigured()) {
    return { ok: false, status: 503, error: "CLOUDINARY_URL is not configured on the server." };
  }
  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return { ok: false, status: 401, error: "Sign in required." };

  const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
  if (userErr || !userData?.user) {
    return { ok: false, status: 401, error: "Invalid or expired session." };
  }
  const { data: role } = await supabaseAdmin.rpc("has_role", {
    _user_id: userData.user.id,
    _role: "admin",
  });
  if (!role) return { ok: false, status: 403, error: "Admin access required." };
  return { ok: true };
}

/** GET — list Cloudinary library with catalog usage counts. */
export async function GET(req: Request) {
  const guard = await requireAdmin(req);
  if (!guard.ok) return NextResponse.json({ error: guard.error }, { status: guard.status });

  try {
    const [assets, prods, cats] = await Promise.all([
      listImages(200),
      supabaseAdmin.from("products").select("images"),
      supabaseAdmin.from("categories").select("image_url"),
    ]);

    const usedUrls: string[] = [];
    prods.data?.forEach((p: any) => p.images?.forEach((u: string) => u && usedUrls.push(u)));
    cats.data?.forEach((c: any) => c.image_url && usedUrls.push(c.image_url));

    const out = assets.map((a) => ({
      name: a.publicId,
      size: a.bytes,
      type: `image/${a.format}`,
      createdAt: a.createdAt,
      previewUrl: a.secureUrl,
      directUrl: a.secureUrl,
    }));

    const usage: Record<string, number> = {};
    out.forEach((a) => {
      usage[a.name] = usedUrls.filter((u) => u.includes(a.name)).length;
    });

    return NextResponse.json({ assets: out, usage, demo: false });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}

/** POST — multipart upload of one image to Cloudinary. */
export async function POST(req: Request) {
  const guard = await requireAdmin(req);
  if (!guard.ok) return NextResponse.json({ error: guard.error }, { status: guard.status });

  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Missing file field." }, { status: 400 });
    }
    const isVideo = file.type.startsWith("video/");
    const maxBytes = isVideo ? VIDEO_MAX_BYTES : IMAGE_MAX_BYTES;
    if (file.size > maxBytes) {
      return NextResponse.json(
        { error: `File exceeds the ${Math.round(maxBytes / (1024 * 1024))}MB limit.` },
        { status: 413 },
      );
    }
    if (isVideo && !/^(video\/(mp4|webm|quicktime|x-matroska))$/.test(file.type)) {
      return NextResponse.json({ error: "Unsupported video type. Use MP4, WebM or MOV." }, { status: 415 });
    }
    // Content-type routing: products | categories | media (default).
    const folder = resolveFolder(form.get("folder"));
    const asset = isVideo ? await uploadVideo(file, folder) : await uploadImage(file, folder);
    return NextResponse.json({
      asset: {
        name: asset.publicId,
        folder: folderPath(folder),
        size: asset.bytes,
        type: isVideo ? `video/${asset.format}` : `image/${asset.format}`,
        createdAt: asset.createdAt,
        previewUrl: asset.secureUrl,
        directUrl: asset.secureUrl,
      },
    });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}

/** DELETE — permanently removes one or more assets by public id. */
export async function DELETE(req: Request) {
  const guard = await requireAdmin(req);
  if (!guard.ok) return NextResponse.json({ error: guard.error }, { status: guard.status });

  try {
    const body = await req.json().catch(() => null);
    const ids: unknown = body?.ids;
    if (!Array.isArray(ids) || ids.length === 0 || !ids.every((i) => typeof i === "string")) {
      return NextResponse.json({ error: "Provide ids: string[] of Cloudinary public ids." }, { status: 400 });
    }
    for (const id of ids) {
      await destroyImage(id);
    }
    return NextResponse.json({ deleted: ids.length });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
