/**
 * /api/admin/settings — the money/logistics settings row (admin only).
 * Brand fields continue through /api/admin/brand-settings (D1 store_settings);
 * this route serves the merged admin view + the settings-table columns.
 */
import { getServerD1 } from "@/server/d1/client";
import { d1SettingsRepository } from "@/server/repositories/d1/settings";
import { bumpSettingsVersion } from "@/server/settings/service";
import { hasApiHeader, jsonWithAuth, requireAdmin } from "@/server/auth/guard";
import type { SettingsRow } from "@/server/repositories/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<Response> {
  const ctx = await requireAdmin(req);
  if (!ctx.ok || !ctx.session) return jsonWithAuth({ error: ctx.error, code: "forbidden" }, { status: ctx.status });
  const db = getServerD1();
  if (!db) return jsonWithAuth({ error: "Backend unavailable.", code: "no_backend" }, { status: 503 });
  return jsonWithAuth(await d1SettingsRepository(db).adminSettings(), { status: 200 }, ctx);
}

export async function PUT(req: Request): Promise<Response> {
  if (!hasApiHeader(req)) return jsonWithAuth({ error: "Missing API header.", code: "csrf" }, { status: 403 });
  const ctx = await requireAdmin(req);
  if (!ctx.ok || !ctx.session) return jsonWithAuth({ error: ctx.error, code: "forbidden" }, { status: ctx.status });
  const db = getServerD1();
  if (!db) return jsonWithAuth({ error: "Backend unavailable.", code: "no_backend" }, { status: 503 });
  let patch: Partial<SettingsRow>;
  try {
    patch = (await req.json()) as Partial<SettingsRow>;
  } catch {
    return jsonWithAuth({ error: "Invalid body.", code: "bad_request" }, { status: 400 });
  }
  await d1SettingsRepository(db).updateSettings(patch);
  await bumpSettingsVersion(); // GLOBAL RULE 4: instant live
  return jsonWithAuth({ ok: true }, { status: 200 }, ctx);
}
