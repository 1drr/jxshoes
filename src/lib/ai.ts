import { getCloudflareContext } from "@opennextjs/cloudflare";

// JxShoes v2 — Phase 5.2: Workers AI provider chain (free plan friendly).
// 1️⃣ Workers AI binding (zero extra cost, same worker)
// 2️⃣ REST fallback via account token (works when binding is absent, e.g. some dev setups)
// 3️⃣ { ok: false } — caller MUST degrade to the deterministic rule-based fallback.

export const STYLIST_MODEL = process.env["WORKERS_AI_MODEL"] ?? "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

export type StylistResult = { ok: true; text: string } | { ok: false; error: string };

function getBinding(): WorkersAi | null {
  try {
    const { env } = getCloudflareContext();
    const ai = (env as { AI?: WorkersAi }).AI;
    return ai ?? null;
  } catch {
    return null; // no CF context (plain node dev / build)
  }
}

/**
 * The Workers AI binding currently returns the OpenAI-compatible chat
 * completion shape (choices[0].message.content); older deployments used a
 * flat {response} string. Accept both (verified against the live binding
 * via /api/admin/ai-check — see G2-8 notes in WORKLOG.md).
 */
function extractModelText(res: unknown): string | null {
  const r = res as {
    response?: unknown;
    choices?: Array<{ message?: { content?: unknown } }>;
  };
  const direct = typeof r.response === "string" ? r.response : null;
  const viaChoice = typeof r.choices?.[0]?.message?.content === "string" ? r.choices[0].message.content : null;
  const text = direct ?? viaChoice;
  return text && text.trim() ? text.trim() : null;
}

async function runBinding(messages: Array<{ role: string; content: string }>, timeoutMs: number): Promise<string | null> {
  const ai = getBinding();
  if (!ai) return null;
  const res = await Promise.race([
    ai.run(STYLIST_MODEL, {
      messages,
      max_tokens: 1200,
      temperature: 0.4,
    }),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs)),
  ]);
  if (!res) throw new Error("binding timeout");
  return extractModelText(res);
}

async function runRest(messages: Array<{ role: string; content: string }>, timeoutMs: number): Promise<string | null> {
  const token = process.env["CLOUDFLARE_API_TOKEN"];
  const account = process.env["CLOUDFLARE_ACCOUNT_ID"];
  if (!token || !account) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${STYLIST_MODEL}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messages, max_tokens: 1200, temperature: 0.4 }),
      signal: ctrl.signal,
    });
    if (!res.ok) {
      console.warn("[ai] REST fallback failed", res.status, await res.text().catch(() => ""));
      return null;
    }
    const json = (await res.json()) as { result?: unknown };
    return extractModelText(json.result);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Runs the stylist model with graceful degradation.
 * Never throws — always resolves. `ok:false` means the caller should use the
 * deterministic fallback scorer.
 */
export async function runStylistModel(
  system: string,
  userPayload: unknown,
  timeoutMs = 20_000,
): Promise<StylistResult> {
  const messages = [
    { role: "system", content: system },
    { role: "user", content: typeof userPayload === "string" ? userPayload : JSON.stringify(userPayload) },
  ];

  const attempts: Array<[string, (m: typeof messages, t: number) => Promise<string | null>]> = [
    ["binding", runBinding],
    ["rest", runRest],
  ];

  for (const [name, fn] of attempts) {
    try {
      const text = await fn(messages, timeoutMs);
      if (text) return { ok: true, text };
    } catch (e) {
      console.warn(`[ai] ${name} attempt failed:`, e instanceof Error ? e.message : e);
    }
  }

  return { ok: false, error: "no-ai-provider" };
}
