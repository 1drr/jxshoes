/**
 * Auth facade — the ONLY auth surface UI code may touch.
 * Today it delegates to the Supabase-backed AuthRepository; G2 swaps the
 * implementation (D1 sessions, HttpOnly cookies, Turnstile) without any UI
 * change. When no backend is configured everything resolves to signed-out
 * and sign-in fails with a clean, user-safe message.
 */
import { getRepositories } from "@/server/repositories";
import { httpRepositories } from "@/server/repositories/http";
import type { AppRole, SessionInfo } from "@/server/repositories/types";

export type { SessionInfo, AppRole };

export async function getSession(): Promise<SessionInfo | null> {
  try {
    return (await getRepositories()).auth.getSession();
  } catch {
    return null;
  }
}

export async function signIn(email: string, password: string): Promise<SessionInfo> {
  return (await getRepositories()).auth.signIn(email, password);
}

export async function signOut(): Promise<void> {
  try {
    await (await getRepositories()).auth.signOut();
  } catch {
    // signing out of a dead session is not an error worth surfacing
  }
}

export function onAuthStateChange(callback: (session: SessionInfo | null) => void): () => void {
  // Browser-only subscription (the http repository listens to broadcast
  // events); server contexts have nothing to observe. httpRepositories is
  // fetch-only, safe for either bundle.
  try {
    if (typeof window === "undefined") return () => undefined;
    return httpRepositories().auth.onAuthStateChange(callback);
  } catch {
    return () => undefined;
  }
}

export async function hasRole(userId: string, role: AppRole): Promise<boolean> {
  try {
    return (await getRepositories()).auth.hasRole(userId, role);
  } catch {
    return false;
  }
}

/** Bearer token from a Request header, for API route guards. */
export function bearerToken(req: Request): string | null {
  const header = req.headers.get("authorization") ?? "";
  return header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() || null : null;
}

/** Verify a bearer token server-side; null when invalid/absent. */
export async function getUserFromToken(token: string): Promise<SessionInfo | null> {
  try {
    return (await getRepositories()).auth.getUserFromToken(token);
  } catch {
    return null;
  }
}

/** Shared API-route guard result. */
export type RouteGuard = { ok: true } | { ok: false; status: number; error: string };

/**
 * requireAdminRoute — verifies the session AND the admin role.
 * G2: when the D1 binding exists this delegates to the cookie-aware guard
 * (HttpOnly cookie first, Bearer header second, rotation applied by the
 * caller when the context carries a Set-Cookie). Falls back to the
 * repository path (Supabase baseline) otherwise.
 */
export async function requireAdminRoute(req: Request): Promise<RouteGuard> {
  if (typeof window === "undefined") {
    try {
      const { getServerD1 } = await import("@/server/d1/client");
      if (getServerD1() != null) {
        const { requireAdmin } = await import("@/server/auth/guard");
        const ctx = await requireAdmin(req);
        return ctx.ok ? { ok: true } : { ok: false, status: ctx.status, error: ctx.error };
      }
    } catch {
      // fall through to the repository-based guard
    }
  }
  const token = bearerToken(req);
  if (!token) return { ok: false, status: 401, error: "Sign in required." };
  try {
    const user = await getUserFromToken(token);
    if (!user) return { ok: false, status: 401, error: "Invalid or expired session." };
    if (!(await hasRole(user.userId, "admin"))) {
      return { ok: false, status: 403, error: "Admin access required." };
    }
    return { ok: true };
  } catch (e) {
    console.error("[auth] admin guard failed:", e);
    return { ok: false, status: 503, error: "Admin verification unavailable on this server." };
  }
}
