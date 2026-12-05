import { NextResponse } from "next/server";
import { getPublicSettingsLive } from "@/server/settings/service";

/**
 * Public storefront settings — GLOBAL RULE 4 live service (KV read-through
 * + version purge on admin writes). Shopper-safe subset only: delivery fees,
 * pixel id and the brand fields; bkash_number and invoice_signature_url are
 * admin-only (bkash surfaces exclusively through delivery-payment after
 * order#+phone match). Degrades to `{}` so callers keep bundled defaults.
 */
export const dynamic = "force-dynamic";

export async function GET() {
  const settings = await getPublicSettingsLive();
  return NextResponse.json(settings ?? {}, {
    headers: { "Cache-Control": "public, max-age=15, stale-while-revalidate=60" },
  });
}
