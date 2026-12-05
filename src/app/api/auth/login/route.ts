/**
 * POST /api/auth/login — session login (G2-2).
 * Guards: D1 fixed-window rate limit (10/5min per IP) + optional Turnstile
 * (TURNSTILE_SECRET_KEY). Sets the HttpOnly session cookie; rotation,
 * lockout and TOTP verification live in the auth repository.
 */
import { getServerD1 } from "@/server/d1/client";
import { checkRateLimit, rateLimitKey } from "@/server/rate-limit";
import { hasApiHeader } from "@/server/auth/guard";
import { authenticate, AuthError } from "@/server/repositories/d1/auth-users";
import { sessionCookieHeader } from "@/server/auth/session";

export const runtime = "nodejs";

const denied = (status: number, error: string, code: string, headers?: Record<string, string>) =>
  new Response(JSON.stringify({ error, code }), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers },
  });

export async function POST(req: Request): Promise<Response> {
  if (!hasApiHeader(req)) return denied(403, "Missing API header.", "csrf");
  const db = getServerD1();
  if (!db) return denied(503, "Auth backend unavailable.", "no_backend");

  const key = await rateLimitKey(db, "login", req);
  const limit = await checkRateLimit(db, `login:${key}`, 10, 5 * 60);
  if (!limit.ok) {
    return denied(429, "Too many sign-in attempts. Please wait a few minutes.", "rate_limited", {
      "Retry-After": String(limit.retryAfterSec),
    });
  }

  let body: { email?: string; password?: string; totpCode?: string; turnstileToken?: string };
  try {
    body = await req.json();
  } catch {
    return denied(400, "Invalid request body.", "bad_request");
  }

  // Cloudflare Turnstile (enabled by setting TURNSTILE_SECRET_KEY).
  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
  if (turnstileSecret) {
    const token = body.turnstileToken;
    const ok = token
      ? await verifyTurnstile(token, turnstileSecret)
      : false;
    if (!ok) return denied(403, "Captcha verification failed.", "turnstile");
  }

  try {
    const result = await authenticate(db, body.email ?? "", body.password ?? "", body.totpCode);
    // The raw token never appears in the response body — only the cookie.
    return new Response(
      JSON.stringify({ userId: result.userId, email: result.email, role: result.role, mustChangePassword: result.mustChangePassword, accessToken: null }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
          "Set-Cookie": sessionCookieHeader(result.accessToken),
        },
      },
    );
  } catch (e) {
    if (e instanceof AuthError) return denied(e.status, e.message, e.code);
    console.error("[auth/login]", e);
    return denied(500, "Sign-in failed unexpectedly.", "internal");
  }
}

async function verifyTurnstile(token: string, secret: string): Promise<boolean> {
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token }),
    });
    const json = (await res.json()) as { success?: boolean };
    return Boolean(json.success);
  } catch {
    return false;
  }
}
