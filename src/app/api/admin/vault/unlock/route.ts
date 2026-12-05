import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { getD1 } from "@/lib/d1";
import {
  VaultConfigError,
  signUnlockTtl,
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
    console.error("[vault:unlock] admin guard failed:", e);
    return { ok: false, status: 503, error: "Admin verification unavailable on this server." };
  }
}

function unavailable(message: string) {
  return NextResponse.json({ error: message }, { status: 503 });
}

/* ------------------------------------------------------------------ */
/* In-memory rate limit: max 5 PIN attempts / 5 min per IP.            */
/* Deliberately module-level Map (not D1) — a per-isolate brake is     */
/* enough for a 15-minute unlock token and adds no DB round-trips.     */
/* ------------------------------------------------------------------ */

const ATTEMPT_WINDOW_MS = 5 * 60_000;
const MAX_ATTEMPTS = 5;
const attempts = new Map<string, { count: number; resetAt: number }>();

function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return fwd?.split(",")[0]?.trim() || "unknown";
}

function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  if (attempts.size > 1_000) {
    // Opportunistic cleanup so the map cannot grow unbounded across isolates.
    for (const [key, entry] of attempts) {
      if (now > entry.resetAt) attempts.delete(key);
    }
  }
  const entry = attempts.get(ip);
  if (!entry || now > entry.resetAt) {
    attempts.set(ip, { count: 1, resetAt: now + ATTEMPT_WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }
  entry.count += 1;
  return {
    allowed: entry.count <= MAX_ATTEMPTS,
    retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
  };
}

/* ------------------------------------------------------------------ */
/* PIN record loading (no bootstrap default — first-use enrollment)    */
/* ------------------------------------------------------------------ */

type MetaRow = { key: string; value: string };
type PinRecord = { salt: string; hash: string };

/**
 * Loads pin_salt/pin_hash from vault_meta. Returns null when the vault has
 * never been enrolled — there is deliberately NO hardcoded default PIN:
 * the first admin must create one via PUT /api/admin/vault/pin, so no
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

const MAX_PIN_LENGTH = 128;

/** POST { pin } → { ok: true, unlockToken } or 403 { ok: false, error }. */
export async function POST(req: Request) {
  const guard = await requireAdmin(req);
  if (!guard.ok) return NextResponse.json({ error: guard.error }, { status: guard.status });

  const limit = checkRateLimit(clientIp(req));
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: `Too many PIN attempts. Try again in ${limit.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  let body: { pin?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const pin = typeof body.pin === "string" ? body.pin : "";
  if (!pin || pin.length > MAX_PIN_LENGTH) {
    return NextResponse.json({ error: "A PIN is required." }, { status: 400 });
  }

  const db = getD1();
  if (!db) return unavailable("D1 database (meghro-ops) is not bound on this server.");

  try {
    const record = await loadPinRecord(db);
    if (!record) {
      // No hardcoded default: the vault requires first-use enrollment.
      return NextResponse.json(
        {
          ok: false,
          error: "Vault PIN has not been created yet. Create a master PIN first.",
          setupRequired: true,
        },
        { status: 409 },
      );
    }
    if (!(await verifyPin(pin, record.salt, record.hash))) {
      return NextResponse.json({ ok: false, error: "Incorrect PIN" }, { status: 403 });
    }
    return NextResponse.json({ ok: true, unlockToken: await signUnlockTtl() });
  } catch (e) {
    if (e instanceof VaultConfigError) {
      return unavailable(
        "Vault key not configured on this server. Set the VAULT_ENCRYPTION_KEY Worker secret to enable credential storage.",
      );
    }
    console.error("[vault:unlock] failed:", e);
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
