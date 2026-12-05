/**
 * POST /api/auth/change-password — self-service password change.
 * Requires the current password (except forced first-change, where the
 * session must carry mustChangePassword). Revokes all other sessions.
 */
import { getServerD1 } from "@/server/d1/client";
import { hasApiHeader, jsonWithAuth, verifyRequest } from "@/server/auth/guard";
import { d1AuthAdminOps, AuthError } from "@/server/repositories/d1/auth-users";
import { createSession, revokeAllSessions, sessionCookieHeader } from "@/server/auth/session";

export const runtime = "nodejs";

export async function POST(req: Request): Promise<Response> {
  if (!hasApiHeader(req)) return jsonWithAuth({ error: "Missing API header.", code: "csrf" }, { status: 403 });
  const ctx = await verifyRequest(req);
  if (!ctx.ok || !ctx.session) return jsonWithAuth({ error: ctx.error, code: "unauthorized" }, { status: ctx.status });
  const db = getServerD1();
  if (!db) return jsonWithAuth({ error: "Backend unavailable.", code: "no_backend" }, { status: 503 });

  let body: { currentPassword?: string; newPassword?: string };
  try {
    body = await req.json();
  } catch {
    return jsonWithAuth({ error: "Invalid request body.", code: "bad_request" }, { status: 400 });
  }

  try {
    const ops = d1AuthAdminOps(db);
    // Forced first change: the account was created with a temp password.
    const current =
      body.currentPassword ?? (ctx.session.mustChangePassword ? null : "");
    if (current === null && !ctx.session.mustChangePassword) {
      return jsonWithAuth({ error: "Current password is required.", code: "current_required" }, { status: 400 });
    }
    await ops.setUserPassword(ctx.session.userId, current === null ? null : current || null, body.newPassword ?? "");
    // Fresh session, everything else revoked.
    await revokeAllSessions(db, ctx.session.userId);
    const { token } = await createSession(db, ctx.session.userId);
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
        "Set-Cookie": sessionCookieHeader(token),
      },
    });
  } catch (e) {
    if (e instanceof AuthError) return jsonWithAuth({ error: e.message, code: e.code }, { status: e.status });
    console.error("[auth/change-password]", e);
    return jsonWithAuth({ error: "Password change failed.", code: "internal" }, { status: 500 });
  }
}
