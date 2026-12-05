import { NextResponse } from "next/server";
import { getPublicSettings } from "@/lib/settings.server";

export const dynamic = "force-dynamic";

/**
 * Public storefront settings — the merged view the client UI should trust:
 *   Supabase RPC (legacy fields)  ∪  Cloudflare D1 brand row (0009 fields)
 *
 * The client `publicSettingsQuery` used to read the Supabase RPC directly,
 * which meant every D1-backed field (logo, favicon, OG, hero media, socials,
 * hotline…) never reached client components. This endpoint is the single
 * merged source for the storefront; it degrades to `{}` on total failure so
 * callers keep their bundled defaults.
 */
export async function GET() {
  const settings = await getPublicSettings();
  return NextResponse.json(settings ?? {}, {
    headers: { "Cache-Control": "public, max-age=15, stale-while-revalidate=60" },
  });
}
