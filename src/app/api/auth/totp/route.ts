/**
 * /api/auth/totp — optional TOTP second factor for team accounts.
 *   POST   → begin enrollment (returns secret + otpauth URL; 10-min window)
 *   PUT    → confirm enrollment with a first valid code
 *   DELETE → disable TOTP (admin must re-authenticate via password)
 * Enrollment secrets are encrypted at rest with VAULT_ENCRYPTION_KEY.
 */
import { getServerD1 } from "@/server/d1/client";
import { hasApiHeader, jsonWithAuth, requireAdmin, verifyRequest } from "@/server/auth/guard";
import { d1AuthAdminOps, AuthError } from "@/server/repositories/d1/auth-users";
import { checkRateLimit, rateLimitKey } from "@/server/rate-limit";

export const runtime = "nodejs";

export async function POST(req: Request): Promise<Response> {
  if (!hasApiHeader(req)) return jsonWithAuth({ error: "Missing API header.", code: "csrf" }, { status: 403 });
  const ctx = await requireAdmin(req);
  if (!ctx.ok || !ctx.session) return jsonWithAuth({ error: ctx.error, code: "forbidden" }, { status: ctx.status });
  const db = getServerD1();
  if (!db) return jsonWithAuth({ error: "Backend unavailable.", code: "no_backend" }, { status: 503 });
  const vaultKey = process.env.VAULT_ENCRYPTION_KEY;
  if (!vaultKey) {
    return jsonWithAuth({ error: "TOTP requires VAULT_ENCRYPTION_KEY to be set.", code: "no_key" }, { status: 503 });
  }
  try {
    const { token, secret, otpauth } = await d1AuthAdminOps(db).beginTotpEnrollment(
      ctx.session.userId,
      vaultKey,
    );
    return jsonWithAuth({ enrollmentToken: token, secret, otpauth }, { status: 200 }, ctx);
  } catch (e) {
    if (e instanceof AuthError) return jsonWithAuth({ error: e.message, code: e.code }, { status: e.status });
    console.error("[auth/totp POST]", e);
    return jsonWithAuth({ error: "Enrollment failed.", code: "internal" }, { status: 500 });
  }
}

export async function PUT(req: Request): Promise<Response> {
  if (!hasApiHeader(req)) return jsonWithAuth({ error: "Missing API header.", code: "csrf" }, { status: 403 });
  const ctx = await verifyRequest(req);
  if (!ctx.ok || !ctx.session) return jsonWithAuth({ error: ctx.error, code: "unauthorized" }, { status: ctx.status });
  const db = getServerD1();
  if (!db) return jsonWithAuth({ error: "Backend unavailable.", code: "no_backend" }, { status: 503 });
  const vaultKey = process.env.VAULT_ENCRYPTION_KEY;
  if (!vaultKey) return jsonWithAuth({ error: "TOTP not configured.", code: "no_key" }, { status: 503 });

  const key = await rateLimitKey(db, "totp-confirm", req);
  const limit = await checkRateLimit(db, `totp:${key}`, 8, 5 * 60);
  if (!limit.ok) return jsonWithAuth({ error: "Too many attempts.", code: "rate_limited" }, { status: 429 });

  let body: { enrollmentToken?: string; code?: string };
  try {
    body = await req.json();
  } catch {
    return jsonWithAuth({ error: "Invalid request body.", code: "bad_request" }, { status: 400 });
  }
  try {
    await d1AuthAdminOps(db).confirmTotpEnrollment(body.enrollmentToken ?? "", body.code ?? "", vaultKey);
    return jsonWithAuth({ ok: true }, { status: 200 }, ctx);
  } catch (e) {
    if (e instanceof AuthError) return jsonWithAuth({ error: e.message, code: e.code }, { status: e.status });
    console.error("[auth/totp PUT]", e);
    return jsonWithAuth({ error: "Confirmation failed.", code: "internal" }, { status: 500 });
  }
}

export async function DELETE(req: Request): Promise<Response> {
  if (!hasApiHeader(req)) return jsonWithAuth({ error: "Missing API header.", code: "csrf" }, { status: 403 });
  const ctx = await requireAdmin(req);
  if (!ctx.ok || !ctx.session) return jsonWithAuth({ error: ctx.error, code: "forbidden" }, { status: ctx.status });
  const db = getServerD1();
  if (!db) return jsonWithAuth({ error: "Backend unavailable.", code: "no_backend" }, { status: 503 });
  await d1AuthAdminOps(db).disableTotp(ctx.session.userId);
  return jsonWithAuth({ ok: true }, { status: 200 }, ctx);
}
