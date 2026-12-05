/**
 * Auth facade — the ONLY auth surface UI code may touch.
 * Today it delegates to the Supabase-backed AuthRepository; G2 swaps the
 * implementation (D1 sessions, HttpOnly cookies, Turnstile) without any UI
 * change. When no backend is configured everything resolves to signed-out
 * and sign-in fails with a clean, user-safe message.
 */
import { getRepositories } from "@/server/repositories";
import type { AppRole, SessionInfo } from "@/server/repositories/types";

export type { SessionInfo, AppRole };

export async function getSession(): Promise<SessionInfo | null> {
  try {
    return await getRepositories().auth.getSession();
  } catch {
    return null;
  }
}

export async function signIn(email: string, password: string): Promise<SessionInfo> {
  return getRepositories().auth.signIn(email, password);
}

export async function signOut(): Promise<void> {
  try {
    await getRepositories().auth.signOut();
  } catch {
    // signing out of a dead session is not an error worth surfacing
  }
}

export function onAuthStateChange(callback: (session: SessionInfo | null) => void): () => void {
  try {
    return getRepositories().auth.onAuthStateChange(callback);
  } catch {
    return () => undefined;
  }
}

export async function hasRole(userId: string, role: AppRole): Promise<boolean> {
  try {
    return await getRepositories().auth.hasRole(userId, role);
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
    return await getRepositories().auth.getUserFromToken(token);
  } catch {
    return null;
  }
}

/** Shared API-route guard result. */
export type RouteGuard = { ok: true } | { ok: false; status: number; error: string };

/**
 * requireAdminRoute — verifies a Bearer session AND the admin role.
 * Server-side only; every admin API route uses this single guard so the
 * authorization semantics stay identical when G2 swaps the backend.
 */
export async function requireAdminRoute(req: Request): Promise<RouteGuard> {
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
