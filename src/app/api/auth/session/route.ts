/** GET /api/auth/session — current session (cookie or Bearer), never 4xx. */
import { hasApiHeader, jsonWithAuth, tokenFromRequest, verifyRequest } from "@/server/auth/guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<Response> {
  // Bearer-based tooling sends the API header; browsers just send the cookie.
  if (hasApiHeader(req) && !req.headers.get("cookie") && !req.headers.get("authorization")) {
    return jsonWithAuth({ session: null }, { status: 200 });
  }
  const ctx = await verifyRequest(req);
  if (!ctx.ok || !ctx.session) {
    const out = new Response(JSON.stringify({ session: null }), {
      status: 200,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
    return out;
  }
  return jsonWithAuth(
    {
      userId: ctx.session.userId,
      email: ctx.session.email,
      role: ctx.session.role,
      mustChangePassword: ctx.session.mustChangePassword,
      accessToken: null,
    },
    { status: 200 },
    ctx,
  );
}
