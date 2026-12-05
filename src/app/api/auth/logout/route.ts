/** POST /api/auth/logout — revoke the current session, clear the cookie. */
import { getServerD1 } from "@/server/d1/client";
import { hasApiHeader, tokenFromRequest } from "@/server/auth/guard";
import { clearedSessionCookieHeader, revokeSession } from "@/server/auth/session";

export const runtime = "nodejs";

export async function POST(req: Request): Promise<Response> {
  const res = new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "Set-Cookie": clearedSessionCookieHeader(),
    },
  });
  if (!hasApiHeader(req)) return res; // clearing the cookie is always safe
  const db = getServerD1();
  const token = tokenFromRequest(req);
  if (db && token) {
    try {
      await revokeSession(db, token);
    } catch (e) {
      console.error("[auth/logout]", e);
    }
  }
  return res;
}
