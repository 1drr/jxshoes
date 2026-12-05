import { NextResponse } from "next/server";
import { requireAdminRoute } from "@/lib/auth";
import { getServerD1 } from "@/server/d1/client";
import { checkRateLimit as checkDistributedLimit } from "@/server/rate-limit";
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
const requireAdmin = requireAdminRoute;

function unavailable(message: string) {
  return NextResponse.json({ error: message }, { status: 503 });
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

  // G2-6: distributed limiter (ops DO first, D1 fallback) — 5 attempts per
  // 5 minutes per IP, matching the engine's PIN guard.
  const d1 = getServerD1();
  if (d1) {
    const limit = await checkDistributedLimit(d1, "vault-pin", req, 5, 5 * 60);
    if (!limit.ok) {
      return NextResponse.json(
        { ok: false, error: `Too many PIN attempts. Try again in ${limit.retryAfterSec}s.` },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
      );
    }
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
  if (!db) return unavailable("The ops D1 database is not bound on this server.");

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
