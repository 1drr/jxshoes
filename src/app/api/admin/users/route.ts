import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminRoute } from "@/lib/auth";
import { getRepositories } from "@/server/repositories";

// JxShoes v2 — Phase 4.4: team management API (admin-only).
// GET    → auth users + their app role (moderator/user)
// POST   → create a team member with a temp password (must change it later)
// PATCH  → promote/demote via the admin-guarded set_user_role RPC

type Guard = { ok: true } | { ok: false; status: number; error: string };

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
  const guard = await requireAdminRoute(req);
  if (!guard.ok) return NextResponse.json({ error: guard.error }, { status: guard.status });

  try {
    const users = await getRepositories().users.listTeam();
    return NextResponse.json({ users });
  } catch (e) {
    console.error("[users] list failed:", e);
    return NextResponse.json({ error: "Could not load team members." }, { status: 503 });
  }
}

export async function POST(req: Request) {
  const guard = await requireAdminRoute(req);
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
    const user = await getRepositories().users.createTeamUser(
      parsed.data.email,
      parsed.data.tempPassword,
      parsed.data.fullName,
      parsed.data.role,
    );
    return NextResponse.json({ user: { id: user.id, email: user.email } });
  } catch (e) {
    console.error("[users] create failed:", e);
    return NextResponse.json({ error: "Could not create team member." }, { status: 503 });
  }
}

export async function PATCH(req: Request) {
  const guard = await requireAdminRoute(req);
  if (!guard.ok) return NextResponse.json({ error: guard.error }, { status: guard.status });

  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  try {
    await getRepositories().users.setUserRole(parsed.data.userId, parsed.data.role);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[users] role change failed:", e);
    return NextResponse.json({ error: "Could not change role." }, { status: 503 });
  }
}
