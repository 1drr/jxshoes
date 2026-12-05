import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { getD1 } from "@/lib/d1";
import {
  VaultConfigError,
  generatePinSalt,
  hashPin,
  verifyPin,
} from "@/lib/vault.server";

type Guard = { ok: true } | { ok: false; status: number; error: string };

/**
 * Verifies the caller holds a valid Supabase session with the admin role.
 * Mirrors /api/admin/brand-settings — degrades to a clean 503 when the server
 * lacks SUPABASE_SERVICE_ROLE_KEY (e.g. local dev) instead of throwing.
 */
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
    console.error("[vault:pin] admin guard failed:", e);
    return { ok: false, status: 503, error: "Admin verification unavailable on this server." };
  }
}

function unavailable(message: string) {
  return NextResponse.json({ error: message }, { status: 503 });
}

type MetaRow = { key: string; value: string };
type PinRecord = { salt: string; hash: string };

/**
 * Loads pin_salt/pin_hash from vault_meta. Returns null when the vault has
 * never been enrolled — there is deliberately NO hardcoded default PIN:
 * the first admin creates the PIN here (first-use enrollment), so no
 * guessable bootstrap credential ever exists in code or in the database.
 */
async function loadPinRecord(db: D1Database): Promise<PinRecord | null> {
  const res = await db
    .prepare("SELECT key, value FROM vault_meta WHERE key IN ('pin_hash', 'pin_salt')")
    .all<MetaRow>();
  const meta: Record<string, string> = {};
  for (const row of res.results ?? []) meta[row.key] = row.value;

  if (meta.pin_hash && meta.pin_salt) {
    return { salt: meta.pin_salt, hash: meta.pin_hash };
  }
  return null;
}

const PIN_MIN_LENGTH = 4;
const PIN_MAX_LENGTH = 12;
const MAX_INPUT_LENGTH = 128;

/**
 * PUT { currentPin?, newPin } — first-use enrollment (no currentPin) when the
 * vault has no PIN yet; otherwise verifies the current master PIN, then
 * re-hashes the new one with a fresh salt and upserts vault_meta.
 * newPin is 4-12 chars.
 */
export async function PUT(req: Request) {
  const guard = await requireAdmin(req);
  if (!guard.ok) return NextResponse.json({ error: guard.error }, { status: guard.status });

  let body: { currentPin?: unknown; newPin?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const currentPin = typeof body.currentPin === "string" ? body.currentPin : "";
  const newPin = typeof body.newPin === "string" ? body.newPin : "";
  if (newPin.length < PIN_MIN_LENGTH || newPin.length > PIN_MAX_LENGTH) {
    return NextResponse.json(
      { error: `New PIN must be ${PIN_MIN_LENGTH}-${PIN_MAX_LENGTH} characters.` },
      { status: 400 },
    );
  }

  const db = getD1();
  if (!db) return unavailable("D1 database (meghro-ops) is not bound on this server.");

  try {
    const record = await loadPinRecord(db);
    const enrollment = record === null;

    // First-use enrollment creates the PIN with no prior secret; every later
    // change must prove knowledge of the current PIN.
    if (!enrollment) {
      if (!currentPin || currentPin.length > MAX_INPUT_LENGTH) {
        return NextResponse.json({ error: "Current PIN is required." }, { status: 400 });
      }
      if (!(await verifyPin(currentPin, record.salt, record.hash))) {
        return NextResponse.json({ ok: false, error: "Current PIN is incorrect." }, { status: 403 });
      }
    }

    // Fresh salt per PIN — never reuse the old salt when rotating.
    const salt = await generatePinSalt();
    const hash = await hashPin(newPin, salt);
    await db
      .prepare(
        `INSERT INTO vault_meta (key, value, updated_at) VALUES ('pin_hash', ?, unixepoch())
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      )
      .bind(hash)
      .run();
    await db
      .prepare(
        `INSERT INTO vault_meta (key, value, updated_at) VALUES ('pin_salt', ?, unixepoch())
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      )
      .bind(salt)
      .run();

    return NextResponse.json({ ok: true, created: enrollment });
  } catch (e) {
    if (e instanceof VaultConfigError) {
      return unavailable(
        "Vault key not configured on this server. Set the VAULT_ENCRYPTION_KEY Worker secret to enable credential storage.",
      );
    }
    console.error("[vault:pin] change failed:", e);
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
