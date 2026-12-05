/**
 * /api/admin/users — team management (admin only, D1 users table).
 * GET    → {users: TeamMember[]}
 * POST   → invite a member (temp password, forced change on first sign-in)
 * PATCH  → role change; refuses to demote the caller's own admin account
 *          (ENGINE_SPEC §2.10 set_user_role semantics).
 */
import { z } from "zod";
import { getServerD1 } from "@/server/d1/client";
import { d1UsersRepository, AuthError } from "@/server/repositories/d1/auth-users";
import { hasApiHeader, jsonWithAuth, requireAdmin } from "@/server/auth/guard";
import { revokeAllSessions } from "@/server/auth/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  fullName: z.string().trim().min(2).max(100),
  role: z.enum(["admin", "moderator", "user"]),
  tempPassword: z.string().min(8).max(72),
});

const patchSchema = z.object({
  userId: z.string().uuid(),
  role: z.enum(["admin", "moderator", "user"]),
});

export async function GET(req: Request): Promise<Response> {
  const ctx = await requireAdmin(req);
  if (!ctx.ok || !ctx.session) return jsonWithAuth({ error: ctx.error }, { status: ctx.status });
  const db = getServerD1();
  if (!db) return jsonWithAuth({ error: "Backend unavailable." }, { status: 503 });
  try {
    const users = await d1UsersRepository(db).listTeam();
    return jsonWithAuth({ users }, { status: 200 }, ctx);
  } catch (e) {
    console.error("[users] list failed:", e);
    return jsonWithAuth({ error: "Could not load team members." }, { status: 503 });
  }
}

export async function POST(req: Request): Promise<Response> {
  if (!hasApiHeader(req)) return jsonWithAuth({ error: "Missing API header." }, { status: 403 });
  const ctx = await requireAdmin(req);
  if (!ctx.ok || !ctx.session) return jsonWithAuth({ error: ctx.error }, { status: ctx.status });
  const db = getServerD1();
  if (!db) return jsonWithAuth({ error: "Backend unavailable." }, { status: 503 });
  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return jsonWithAuth({ error: parsed.error.issues[0]?.message ?? "Invalid payload" }, { status: 400 });
  }
  try {
    const user = await d1UsersRepository(db).createTeamUser(
      parsed.data.email,
      parsed.data.tempPassword,
      parsed.data.fullName,
      parsed.data.role,
    );
    return jsonWithAuth({ user: { id: user.id, email: user.email } }, { status: 201 }, ctx);
  } catch (e) {
    if (e instanceof AuthError) return jsonWithAuth({ error: e.message }, { status: e.status });
    console.error("[users] create failed:", e);
    return jsonWithAuth({ error: "Could not create team member." }, { status: 503 });
  }
}

export async function PATCH(req: Request): Promise<Response> {
  if (!hasApiHeader(req)) return jsonWithAuth({ error: "Missing API header." }, { status: 403 });
  const ctx = await requireAdmin(req);
  if (!ctx.ok || !ctx.session) return jsonWithAuth({ error: ctx.error }, { status: ctx.status });
  const db = getServerD1();
  if (!db) return jsonWithAuth({ error: "Backend unavailable." }, { status: 503 });
  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return jsonWithAuth({ error: "Invalid payload" }, { status: 400 });

  // Self-demote guard (ENGINE_SPEC §2.10).
  if (parsed.data.userId === ctx.session.userId && parsed.data.role !== "admin") {
    return jsonWithAuth({ error: "You cannot demote your own admin account." }, { status: 409 });
  }
  // Demoting another admin revokes their sessions immediately.
  if (parsed.data.role === "user" || parsed.data.role === "moderator") {
    await revokeAllSessions(db, parsed.data.userId).catch(() => undefined);
  }
  try {
    await d1UsersRepository(db).setUserRole(parsed.data.userId, parsed.data.role);
    return jsonWithAuth({ ok: true }, { status: 200 }, ctx);
  } catch (e) {
    console.error("[users] role change failed:", e);
    return jsonWithAuth({ error: "Could not change role." }, { status: 503 });
  }
}
