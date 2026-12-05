import { NextResponse } from "next/server";
import { bumpSettingsVersion } from "@/server/settings/service";
import { requireAdminRoute } from "@/lib/auth";
import { getD1, invalidateBrandSettingsCache } from "@/lib/d1";
import {
  BRAND_SETTINGS_FIELDS,
  EMPTY_BRAND_SETTINGS,
  sanitizeBrandSettings,
  type BrandSettings,
} from "@/lib/brand-settings";

type Guard = { ok: true } | { ok: false; status: number; error: string };

/**
 * Verifies the caller holds a valid Supabase session with the admin role.
 * Mirrors /api/admin/media — but degrades to a clean 503 when the server
 * lacks SUPABASE_SERVICE_ROLE_KEY (e.g. local dev) instead of throwing.
 */
const requireAdmin = requireAdminRoute;

function d1Unavailable() {
  return NextResponse.json(
    { error: "The ops D1 database is not bound on this server." },
    { status: 503 },
  );
}

/** GET — current brand/settings row (null settings = nothing configured yet). */
export async function GET(req: Request) {
  const guard = await requireAdmin(req);
  if (!guard.ok) return NextResponse.json({ error: guard.error }, { status: guard.status });

  const db = getD1();
  if (!db) return d1Unavailable();

  try {
    const cols = BRAND_SETTINGS_FIELDS.join(", ");
    const row = await db
      .prepare(`SELECT ${cols} FROM store_settings WHERE id = 1`)
      .first<BrandSettings>();
    return NextResponse.json({ settings: row ?? null });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}

/**
 * PUT — upsert whitelisted brand/settings fields (merged over the stored row).
 * Values are sanitized server-side; the admin form is never trusted raw.
 */
export async function PUT(req: Request) {
  const guard = await requireAdmin(req);
  if (!guard.ok) return NextResponse.json({ error: guard.error }, { status: guard.status });

  const db = getD1();
  if (!db) return d1Unavailable();

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  try {
    const cols = BRAND_SETTINGS_FIELDS.join(", ");
    const current = await db
      .prepare(`SELECT ${cols} FROM store_settings WHERE id = 1`)
      .first<BrandSettings>();
    const merged: BrandSettings = {
      ...EMPTY_BRAND_SETTINGS,
      ...(current ?? {}),
      ...sanitizeBrandSettings(body),
    };

    const fields = BRAND_SETTINGS_FIELDS;
    const placeholders = fields.map(() => "?").join(", ");
    const updates = fields.map((f) => `${f} = excluded.${f}`).join(", ");
    await db
      .prepare(
        `INSERT INTO store_settings (id, ${cols}, updated_at)
         VALUES (1, ${placeholders}, unixepoch())
         ON CONFLICT(id) DO UPDATE SET ${updates}, updated_at = excluded.updated_at`,
      )
      .bind(...fields.map((f) => merged[f] ?? ""))
      .run();

    invalidateBrandSettingsCache();
    await bumpSettingsVersion(); // GLOBAL RULE 4: settings go live instantly
    return NextResponse.json({ ok: true, settings: merged });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
