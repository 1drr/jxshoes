/** POST /api/auth/logout-all — revoke every session of the signed-in user. */
import { getServerD1 } from "@/server/d1/client";
import { hasApiHeader, jsonWithAuth, requireAdmin, verifyRequest } from "@/server/auth/guard";
import { clearedSessionCookieHeader, revokeAllSessions } from "@/server/auth/session";

export const runtime = "nodejs";

export async function POST(req: Request): Promise<Response> {
  if (!hasApiHeader(req)) return jsonWithAuth({ error: "Missing API header.", code: "csrf" }, { status: 403 });
  const ctx = await verifyRequest(req);
  if (!ctx.ok || !ctx.session) {
    return jsonWithAuth({ error: ctx.error, code: "unauthorized" }, { status: ctx.status });
  }
  void requireAdmin; // any signed-in account may log out its own sessions
  const db = getServerD1();
  if (!db) return jsonWithAuth({ error: "Backend unavailable.", code: "no_backend" }, { status: 503 });
  const revoked = await revokeAllSessions(db, ctx.session.userId);
  return new Response(JSON.stringify({ ok: true, revoked }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "Set-Cookie": clearedSessionCookieHeader(),
    },
  });
}
