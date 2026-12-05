/**
 * POST /api/auth/bootstrap — one-time first-admin creation (G2-2).
 * Never "first signup wins": the caller must hold the BOOTSTRAP_ADMIN_TOKEN
 * Worker secret (constant-time compare); once any user exists the endpoint
 * is permanently closed (403).
 */
import { getServerD1 } from "@/server/d1/client";
import { hasApiHeader } from "@/server/auth/guard";
import { bootstrapFirstAdmin, AuthError } from "@/server/repositories/d1/auth-users";
import { sessionCookieHeader } from "@/server/auth/session";
import { timingSafeEqualHex, sha256Hex } from "@/server/repositories/util";

export const runtime = "nodejs";

const json = (status: number, body: Record<string, unknown>, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers },
  });

export async function POST(req: Request): Promise<Response> {
  if (!hasApiHeader(req)) return json(403, { error: "Missing API header.", code: "csrf" });
  const db = getServerD1();
  if (!db) return json(503, { error: "Auth backend unavailable.", code: "no_backend" });

  let body: { token?: string; email?: string; password?: string; fullName?: string };
  try {
    body = await req.json();
  } catch {
    return json(400, { error: "Invalid request body.", code: "bad_request" });
  }

  const secret = process.env.BOOTSTRAP_ADMIN_TOKEN;
  if (!secret) {
    return json(503, { error: "Bootstrap is not configured on this Worker.", code: "not_configured" });
  }
  // Constant-time comparison of the presented token against the secret.
  const [a, b] = await Promise.all([sha256Hex(body.token ?? ""), sha256Hex(secret)]);
  if (!body.token || !timingSafeEqualHex(a, b)) {
    return json(401, { error: "Invalid bootstrap token.", code: "invalid_token" });
  }

  try {
    const session = await bootstrapFirstAdmin(
      db,
      secret,
      body.email ?? "",
      body.password ?? "",
      body.fullName ?? "",
    );
    return json(
      201,
      { userId: session.userId, email: session.email, accessToken: null },
      { "Set-Cookie": sessionCookieHeader(session.accessToken ?? "") },
    );
  } catch (e) {
    if (e instanceof AuthError) return json(e.status, { error: e.message, code: e.code });
    console.error("[auth/bootstrap]", e);
    return json(500, { error: "Bootstrap failed unexpectedly.", code: "internal" });
  }
}
