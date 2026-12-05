import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { getD1 } from "@/lib/d1";
import {
  MAX_FIELD_VALUE_LENGTH,
  VaultConfigError,
  decryptField,
  encryptField,
  fromStorageValue,
  isAlwaysOverwriteField,
  isMaskedField,
  mask,
  resolveScopeFields,
  scopeIsConfigured,
  toStorageValue,
  verifyUnlockToken,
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
    console.error("[vault] admin guard failed:", e);
    return { ok: false, status: 503, error: "Admin verification unavailable on this server." };
  }
}

function unavailable(message: string) {
  return NextResponse.json({ error: message }, { status: 503 });
}

function vaultUnavailable() {
  return unavailable(
    "Vault key not configured on this server. Set the VAULT_ENCRYPTION_KEY Worker secret to enable credential storage.",
  );
}

type VaultRow = { field: string; value_enc: string };

/**
 * Reads + decrypts every stored field for a scope and shapes the admin-facing
 * response: masked strings for secrets, real values for identifiers/urls,
 * booleans for autoDispatch. Plaintext never leaves this function.
 */
async function readScopeMasked(
  db: D1Database,
  scope: string,
  whitelist: readonly string[],
): Promise<{ fields: Record<string, string | boolean>; configured: boolean }> {
  const res = await db
    .prepare("SELECT field, value_enc FROM vault_secrets WHERE scope = ?")
    .bind(scope)
    .all<VaultRow>();

  const stored: Record<string, string> = {};
  for (const row of res.results ?? []) {
    try {
      stored[row.field] = await decryptField(row.value_enc);
    } catch (e) {
      // A row encrypted with a previous/rotated key must never crash the page.
      console.error(`[vault] decrypt failed for ${scope}/${row.field}:`, e);
    }
  }

  const fields: Record<string, string | boolean> = {};
  for (const field of whitelist) {
    const value = stored[field] ?? "";
    fields[field] = isMaskedField(field) ? mask(value) : fromStorageValue(field, value);
  }
  return { fields, configured: scopeIsConfigured(whitelist, stored) };
}

/** GET?scope=payment:bkash_direct → masked field map + honest configured flag. */
export async function GET(req: Request) {
  const guard = await requireAdmin(req);
  if (!guard.ok) return NextResponse.json({ error: guard.error }, { status: guard.status });

  const scope = new URL(req.url).searchParams.get("scope") ?? "";
  const whitelist = resolveScopeFields(scope);
  if (!whitelist) {
    return NextResponse.json({ error: "Unknown vault scope." }, { status: 400 });
  }

  const db = getD1();
  if (!db) return unavailable("D1 database (meghro-ops) is not bound on this server.");

  try {
    return NextResponse.json(await readScopeMasked(db, scope, whitelist));
  } catch (e) {
    if (e instanceof VaultConfigError) return vaultUnavailable();
    console.error("[vault] GET failed:", e);
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}

/**
 * PUT { scope, fields, unlockToken } — persists whitelisted credential fields.
 *  • Secret fields (appKey/appSecret/apiKey/secretKey): empty string keeps the
 *    existing value untouched; a non-empty value replaces it (encrypted).
 *  • Non-secret fields (mode/autoDispatch/webhookUrl) are always overwritten.
 * Requires a valid (unexpired) unlock token from /api/admin/vault/unlock.
 */
export async function PUT(req: Request) {
  const guard = await requireAdmin(req);
  if (!guard.ok) return NextResponse.json({ error: guard.error }, { status: guard.status });

  const db = getD1();
  if (!db) return unavailable("D1 database (meghro-ops) is not bound on this server.");

  let body: { scope?: unknown; fields?: unknown; unlockToken?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const scope = typeof body.scope === "string" ? body.scope : "";
  const whitelist = resolveScopeFields(scope);
  if (!whitelist) {
    return NextResponse.json({ error: "Unknown vault scope." }, { status: 400 });
  }
  if (typeof body.fields !== "object" || body.fields === null) {
    return NextResponse.json({ error: "Missing fields object." }, { status: 400 });
  }
  if (!(await verifyUnlockToken(body.unlockToken as string))) {
    return NextResponse.json(
      { ok: false, error: "Vault session expired or locked. Unlock again to save." },
      { status: 403 },
    );
  }

  try {
    const incoming = body.fields as Record<string, unknown>;
    for (const [field, rawValue] of Object.entries(incoming)) {
      if (!whitelist.includes(field)) continue; // ignore unknown fields silently

      const value = toStorageValue(field, rawValue);
      if (value === null) {
        return NextResponse.json({ error: `Invalid value for field "${field}".` }, { status: 400 });
      }
      if (value.length > MAX_FIELD_VALUE_LENGTH) {
        return NextResponse.json(
          { error: `Field "${field}" exceeds ${MAX_FIELD_VALUE_LENGTH} characters.` },
          { status: 400 },
        );
      }
      // Secrets: blank = keep what's stored. Non-secrets: always overwrite.
      if (value === "" && !isAlwaysOverwriteField(field)) continue;

      const value_enc = await encryptField(value);
      await db
        .prepare(
          `INSERT INTO vault_secrets (scope, field, value_enc, updated_at)
           VALUES (?, ?, ?, unixepoch())
           ON CONFLICT(scope, field) DO UPDATE
             SET value_enc = excluded.value_enc, updated_at = excluded.updated_at`,
        )
        .bind(scope, field, value_enc)
        .run();
    }

    const masked = await readScopeMasked(db, scope, whitelist);
    return NextResponse.json({ ok: true, ...masked });
  } catch (e) {
    if (e instanceof VaultConfigError) return vaultUnavailable();
    console.error("[vault] PUT failed:", e);
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
