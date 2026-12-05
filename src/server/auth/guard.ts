/**
 * Authorization layer (G2-3) — the explicit replacement for Postgres RLS
 * (ENGINE_SPEC §4). One permission matrix, enforced server-side on every
 * route; tests pin every boundary (moderator = orders only, column-guarded).
 *
 * Roles: admin (full), moderator (orders + dispatch + payment confirm +
 * SMS trigger, limited columns), user (no admin access).
 */
import { getServerD1 } from "../d1/client";
import {
  cookieFromRequest,
  sessionCookieHeader,
  verifySessionToken,
  type VerifiedSession,
} from "./session";

/** Bearer token from an Authorization header (kept local to avoid cycles). */
function bearerTokenLocal(req: Request): string | null {
  const header = req.headers.get("authorization") ?? "";
  return header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() || null : null;
}

export type Role = "admin" | "moderator" | "user";

export interface RouteContext {
  ok: boolean;
  status: number;
  error: string;
  session?: VerifiedSession;
  /** Set-Cookie value when session rotation happened (attach to response). */
  setCookie?: string;
}

/** Extract the session token from the cookie or the Bearer header. */
export function tokenFromRequest(req: Request): string | null {
  return cookieFromRequest(req, "jxshoes_session") ?? bearerTokenLocal(req);
}

/**
 * CSRF guard for state-changing routes. Passes when EITHER:
 *  - the custom `X-JxShoes-Api` header is present (browsers require a CORS
 *    preflight to send custom headers cross-origin; we never answer one), or
 *  - Fetch Metadata `Sec-Fetch-Site` is same-origin/none (set by the
 *    browser, unspoofable by JS; cross-site posts carry `cross-site`).
 * curl/smoke tools simply send the custom header.
 */
export function hasApiHeader(req: Request): boolean {
  if (req.headers.get("x-jxshoes-api") === "1") return true;
  const site = req.headers.get("sec-fetch-site");
  return site === "same-origin" || site === "none";
}

/** Verify the request's session; never throws. */
export async function verifyRequest(req: Request): Promise<RouteContext> {
  const db = getServerD1();
  if (!db) return { ok: false, status: 503, error: "Data backend unavailable." };
  const token = tokenFromRequest(req);
  if (!token) return { ok: false, status: 401, error: "Sign in required." };
  const session = await verifySessionToken(db, token);
  if (!session) return { ok: false, status: 401, error: "Invalid or expired session." };
  const ctx: RouteContext = { ok: true, status: 200, error: "", session };
  if (session.rotatedToken) ctx.setCookie = sessionCookieHeader(session.rotatedToken);
  return ctx;
}

/**
 * Route guard with the role matrix. `roles` lists the roles allowed;
 * moderator-only routes pass ["moderator"], shared order routes pass
 * ["admin", "moderator"].
 */
export async function requireRole(req: Request, ...roles: Role[]): Promise<RouteContext> {
  const ctx = await verifyRequest(req);
  if (!ctx.ok) return ctx;
  if (!roles.includes(ctx.session!.role as Role)) {
    return { ok: false, status: 403, error: "You do not have access to this resource." };
  }
  return ctx;
}

export const requireAdmin = (req: Request) => requireRole(req, "admin");
export const requireOrderAccess = (req: Request) => requireRole(req, "admin", "moderator");

// ── Object-level policy: order updates (ENGINE_SPEC §3, 0013 guard) ────────

/** Columns a moderator may change on an order (admin: any). */
const MODERATOR_ORDER_COLUMNS = new Set([
  "status",
  "payment_status",
  "payment_sender",
  "note",
  "payment_submitted_at",
]);

export type OrderPatchColumns = Record<string, unknown>;

/** Column policy: strips fields the role may not write. Throws on illegal. */
export function enforceOrderColumnPolicy(
  role: Role,
  patch: OrderPatchColumns,
): OrderPatchColumns {
  if (role === "admin") return patch;
  const illegal = Object.keys(patch).filter((k) => !MODERATOR_ORDER_COLUMNS.has(k));
  if (illegal.length) {
    throw Object.assign(new Error(`Moderators may not modify: ${illegal.join(", ")}.`), {
      status: 403,
    });
  }
  return patch;
}

/** Attach auth context to a JSON response (rotation cookie, no-store). */
export function jsonWithAuth(body: unknown, init: ResponseInit, ctx?: RouteContext): Response {
  const headers = new Headers(init.headers);
  headers.set("Cache-Control", "no-store");
  if (ctx?.setCookie) headers.set("Set-Cookie", ctx.setCookie);
  return new Response(JSON.stringify(body), { ...init, headers });
}
