import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

// JxShoes v2 — Phase 4.4: team management API (admin-only).
// GET    → auth users + their app role (moderator/user)
// POST   → create a team member with a temp password (must change it later)
// PATCH  → promote/demote via the admin-guarded set_user_role RPC

type Guard = { ok: true } | { ok: false; status: number; error: string };

async function requireAdmin(req: Request): Promise<Guard> {
  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return { ok: false, status: 401, error: "Sign in required." };
  try {
    const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
    if (userErr || !userData?.user) {
      return { ok: false, status: 401, error: "Invalid or expired session." };
    }
    const { data: role } = await supabaseAdmin.rpc("has_role", {
      _user_id: userData.user.id,
      _role: "admin",
    });
    if (!role) return { ok: false, status: 403, error: "Admin access required." };
    return { ok: true };
  } catch (e) {
    console.error("[users] admin guard failed:", e);
    return { ok: false, status: 503, error: "Admin verification unavailable on this server." };
  }
}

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

export async function GET(req: Request) {
  const guard = await requireAdmin(req);
  if (!guard.ok) return NextResponse.json({ error: guard.error }, { status: guard.status });

  try {
    const { data: list, error } = await supabaseAdmin.auth.admin.listUsers({ perPage: 200 });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    const { data: roles } = await supabaseAdmin.from("user_roles").select("user_id, role");
    const roleMap = new Map((roles ?? []).map((r) => [r.user_id, r.role]));
    const users = (list.users ?? []).map((u) => ({
      id: u.id,
      email: u.email ?? "",
      fullName: (u.user_metadata?.full_name as string) ?? "",
      createdAt: u.created_at,
      lastSignInAt: u.last_sign_in_at,
      role: roleMap.get(u.id) ?? "user",
    }));
    return NextResponse.json({ users });
  } catch (e) {
    console.error("[users] list failed:", e);
    return NextResponse.json({ error: "Could not load team members." }, { status: 503 });
  }
}

export async function POST(req: Request) {
  const guard = await requireAdmin(req);
  if (!guard.ok) return NextResponse.json({ error: guard.error }, { status: guard.status });

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid payload" },
      { status: 400 },
    );
  }

  try {
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email: parsed.data.email,
      password: parsed.data.tempPassword,
      email_confirm: true,
      user_metadata: { full_name: parsed.data.fullName },
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    if (!data.user) return NextResponse.json({ error: "User creation failed." }, { status: 500 });

    // Insert the role directly (service key); set_user_role RPC needs a JWT.
    await supabaseAdmin.from("user_roles").insert({ user_id: data.user.id, role: parsed.data.role });
    return NextResponse.json({ user: { id: data.user.id, email: data.user.email } });
  } catch (e) {
    console.error("[users] create failed:", e);
    return NextResponse.json({ error: "Could not create team member." }, { status: 503 });
  }
}

export async function PATCH(req: Request) {
  const guard = await requireAdmin(req);
  if (!guard.ok) return NextResponse.json({ error: guard.error }, { status: guard.status });

  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  try {
    const { error } = await supabaseAdmin.rpc("set_user_role", {
      _user_id: parsed.data.userId,
      _role: parsed.data.role,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[users] role change failed:", e);
    return NextResponse.json({ error: "Could not change role." }, { status: 503 });
  }
}
