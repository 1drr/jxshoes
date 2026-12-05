/**
 * GET /api/admin/ai-check — Workers AI binding diagnostic (admin only).
 * Runs a trivial prompt through the binding and reports latency or the
 * raw error, so model/binding problems are visible without log access.
 */
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { jsonWithAuth, requireAdmin } from "@/server/auth/guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<Response> {
  const ctx = await requireAdmin(req);
  if (!ctx.ok || !ctx.session) return jsonWithAuth({ error: ctx.error }, { status: ctx.status });
  const model = process.env.WORKERS_AI_MODEL ?? "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
  const url = new URL(req.url);
  const full = url.searchParams.get("full") === "1";
  try {
    const { env } = getCloudflareContext() as unknown as { env?: { AI?: { run: (m: string, i: unknown) => Promise<unknown> } } };
    if (!env?.AI) {
      return jsonWithAuth({ ok: false, error: "AI binding absent", model }, { status: 503 }, ctx);
    }
    const started = Date.now();
    // full=1 runs the exact stylist-tier call (system prompt + catalog
    // payload + parse-identical settings) to reproduce route failures.
    const res = full
      ? await env.AI.run(model, {
          messages: [
            {
              role: "system",
              content:
                "You are a stylist for Bangladesh. Catalog of in-stock items is given as JSON. Output STRICT JSON only, no markdown fences: {\"picks\":[{\"product_id\":\"<exact id>\",\"reason\":\"<one sentence>\"}],\"message\":\"<one sentence>\"}",
            },
            {
              role: "user",
              content: JSON.stringify({
                request: "comfortable office shoes",
                occasion: "office",
                size: "41",
                max_budget_taka: 4000,
                catalog: [
                  { id: "1b567628-408d-40dc-8af5-d555c2624f4d", name: "AI Finder Sneaker", price: 3200, sizes: ["40", "41", "42"], colors: ["White"], category: null, description: "Comfortable everyday sneaker" },
                ],
              }),
            },
          ],
          max_tokens: 1200,
          temperature: 0.4,
        })
      : await env.AI.run(model, {
          messages: [
            { role: "system", content: "Reply with the single word: ok" },
            { role: "user", content: "ping" },
          ],
          max_tokens: 8,
        });
    const raw = url.searchParams.get("raw") === "1";
    if (raw) {
      return jsonWithAuth({ ok: true, model, full, raw: JSON.parse(JSON.stringify(res)) }, { status: 200 }, ctx);
    }
    const text = (res as { response?: string }).response ?? JSON.stringify(res).slice(0, 300);
    return jsonWithAuth(
      { ok: true, model, full, latencyMs: Date.now() - started, sample: typeof text === "string" ? text.slice(0, 400) : text },
      { status: 200 },
      ctx,
    );
  } catch (e) {
    return jsonWithAuth(
      { ok: false, model, full, error: e instanceof Error ? e.message : String(e) },
      { status: 502 },
      ctx,
    );
  }
}
