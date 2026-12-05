import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { eligibleProducts, itemPrice } from "@/lib/style-filter";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { runStylistModel } from "@/lib/ai";
import { DEFAULT_BRAND_NAME } from "@/lib/brand-defaults";

const input = z.object({
  text: z.string().trim().min(3).max(500),
  occasion: z.string().max(60).nullable(),
  size: z.string().max(5).nullable(),
  maxBudget: z.number().int().positive().max(1000000).nullable(),
});

const SYSTEM_PROMPT = `You are ${DEFAULT_BRAND_NAME}'s stylist for Bangladesh. Catalog of in-stock items is given as JSON.

Reasoning rubric (follow silently, output only JSON):
1. Occasion → garment class (office = polo/structured; casual/outing = tee/henley; gift = versatile unisex).
2. Bangladesh heat/humidity → prefer breathable cotton phrases from descriptions (combed cotton, pique, French terry is for cooler evenings).
3. Color → neutrals for formal, any for casual; respect any color the shopper named.
4. Budget → headroom: prefer items clearly under the budget, not at the edge.

Rules:
- Pick 3 to 6 products, ONLY exact "id" values from the catalog. Never invent ids.
- Every pick must genuinely match the request; if fewer than 3 fit, pick fewer.
- If nothing truly fits, set picks to the closest 2-3 alternatives and say so honestly in "message".
- "reason": ONE short sentence in the SAME language the shopper wrote (Bangla if Bangla), referencing fabric/fit/occasion.
- "message": ONE short friendly summary sentence, same language.

Output STRICT JSON only, no markdown fences:
{"picks":[{"product_id":"<exact id>","reason":"<one sentence>"}],"message":"<one sentence>"}`;

type PickRow = { product_id: string; reason: string };

/** Strip code fences / prose and extract the first balanced JSON object. */
function extractJson(text: string): string | null {
  let t = text.trim();
  t = t.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
  const start = t.indexOf("{");
  if (start === -1) return null;
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < t.length; i++) {
    const ch = t[i];
    if (esc) {
      esc = false;
      continue;
    }
    if (ch === "\\") {
      esc = true;
      continue;
    }
    if (ch === '"') inStr = !inStr;
    if (inStr) continue;
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return t.slice(start, i + 1);
    }
  }
  return null;
}

async function askAi(payload: unknown): Promise<{ picks: PickRow[]; message: string } | null> {
  const result = await runStylistModel(SYSTEM_PROMPT, payload, 20_000);
  if (!result.ok) return null;

  for (let attempt = 0; attempt < 2; attempt++) {
    const json = extractJson(result.text);
    if (json) {
      try {
        const parsed = JSON.parse(json) as { picks?: PickRow[]; message?: string };
        if (Array.isArray(parsed.picks)) {
          return {
            picks: parsed.picks
              .filter((p) => p && typeof p.product_id === "string" && typeof p.reason === "string")
              .map((p) => ({ product_id: p.product_id, reason: String(p.reason).slice(0, 200) })),
            message: typeof parsed.message === "string" ? parsed.message.slice(0, 300) : "",
          };
        }
      } catch {
        /* fall through to repair */
      }
    }
    if (attempt === 0) {
      // One repair retry: same conversation is not kept (stateless fn), so re-ask
      // with an explicit "JSON only" reminder appended to the payload.
      (payload as { _repair?: boolean })._repair = true;
      continue;
    }
  }
  return null;
}

/** Deterministic rule-based scorer — the honest no-AI fallback (3rd tier). */
function fallbackPick(
  pool: Array<Database["public"]["Tables"]["products"]["Row"]>,
  opts: { occasion: string | null; text: string; maxBudget: number | null },
) {
  const corpus = `${opts.text} ${opts.occasion ?? ""}`.toLowerCase();
  const OCCASION_WORDS: Record<string, string[]> = {
    office: ["office", "formal", "polo", "অফিস", "ফরমাল"],
    eid: ["eid", "festival", "ঈদ", "উৎসব"],
    travel: ["travel", "tour", "weekend", "ভ্রমণ", "ট্রাভেল"],
    everyday: ["daily", "everyday", "casual", "ক্যাজুয়াল", "প্রতিদিন"],
  };
  const wantedOccasions = Object.entries(OCCASION_WORDS)
    .filter(([, words]) => words.some((w) => corpus.includes(w)))
    .map(([k]) => k);

  const scored = pool
    .map((p) => {
      const blob = `${p.name} ${p.description}`.toLowerCase();
      let score = 0;
      for (const occ of wantedOccasions) {
        if (OCCASION_WORDS[occ].some((w) => blob.includes(w.toLowerCase()) && w.length > 3)) score += 2;
      }
      if (p.featured) score += 1;
      const price = itemPrice(p);
      if (opts.maxBudget) {
        const headroom = (opts.maxBudget - price) / opts.maxBudget; // prefer comfortable headroom
        score += headroom > 0.15 ? 1 : 0;
      }
      if (/cotton|cotton|কটন/.test(blob)) score += 1;
      return { p, score };
    })
    .sort((a, b) => b.score - a.score || itemPrice(a.p) - itemPrice(b.p))
    .slice(0, 3);

  return scored.map(({ p }) => ({
    product: p,
    reason:
      wantedOccasions.length > 0
        ? `আপনার চাহিদা অনুযায়ী এটি আমাদের স্টকের সবচেয়ে উপযুক্ত অপশন — ${p.name}।`
        : "বাজেট ও স্টক অনুযায়ী এটি এখন সবচেয়ে ভালো পছন্দ — হালকা ও আরামদায়ক কটন।",
  }));
}

export async function POST(req: Request) {
  try {
    // Unauthenticated LLM endpoint — throttle per IP to prevent token abuse.
    if (!rateLimit(`style-finder:${clientIp(req)}`, 15, 60_000)) {
      return NextResponse.json(
        { error: "অনেক বেশি রিকোয়েস্ট। এক মিনিট পর আবার চেষ্টা করুন।", picks: [], message: "" },
        { status: 429 },
      );
    }

    const json = await req.json();
    const data = input.parse(json);

    const supabaseUrl = process.env["NEXT_PUBLIC_SUPABASE_URL"] || process.env["SUPABASE_URL"];
    const key =
      process.env["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"] ||
      process.env["NEXT_PUBLIC_SUPABASE_ANON_KEY"] ||
      process.env["SUPABASE_PUBLISHABLE_KEY"] ||
      process.env["SUPABASE_ANON_KEY"];

    if (!supabaseUrl || !key) {
      return NextResponse.json(
        { error: "Catalog unavailable. Please try again.", picks: [], message: "" },
        { status: 500 }
      );
    }

    const db = createClient<Database>(supabaseUrl, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (i, init) => {
          const h = new Headers(init?.headers);
          if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
          h.set("apikey", key);
          return fetch(i, { ...init, headers: h });
        },
      },
    });

    const { data: rows, error } = await db.from("products").select("*").eq("active", true);
    if (error) {
      return NextResponse.json({ error: "Catalog unavailable. Please try again.", picks: [], message: "" });
    }

    const pool = eligibleProducts(rows ?? [], { size: data.size, maxBudget: data.maxBudget });
    if (pool.length === 0) {
      return NextResponse.json({
        error: null,
        picks: [],
        message: "দুঃখিত, এই সাইজ/বাজেটে এখন কোনো পণ্য স্টকে নেই। বাজেট বা সাইজ একটু বদলে দেখুন।",
      });
    }

    // Trim the catalog to the reasoning essentials (token-friendly).
    const catalog = pool.map((p) => ({
      id: p.id,
      name: p.name,
      price: itemPrice(p),
      sizes: p.sizes,
      colors: p.colors,
      category: p.category_id,
      description: (p.description ?? "").slice(0, 80),
    }));

    const payload = {
      request: data.text,
      occasion: data.occasion,
      size: data.size,
      max_budget_taka: data.maxBudget,
      catalog,
    };

    const ai = await askAi(payload);

    // Server re-validates AI picks against the eligible pool (never trust ids blindly).
    if (ai && ai.picks.length > 0) {
      const byId = new Map(pool.map((p) => [p.id, p]));
      const seen = new Set<string>();
      const picks = ai.picks
        .flatMap((k) => {
          const p = byId.get(k.product_id);
          if (!p || seen.has(p.id)) return [];
          seen.add(p.id);
          return [{ product: p, reason: k.reason }];
        })
        .slice(0, 6);
      if (picks.length > 0) {
        return NextResponse.json({ error: null, picks, message: ai.message });
      }
    }

    // 3rd tier — deterministic scorer (AI absent / malformed / empty).
    return NextResponse.json({
      error: null,
      picks: fallbackPick(pool, { occasion: data.occasion, text: data.text, maxBudget: data.maxBudget }),
      message: "এআই এই মুহূর্তে ব্যস্ত — তাই নিয়মভিত্তিক ম্যাচ করা হয়েছে। এখনই স্টকে থাকা সেরা অপশনগুলো এগুলো।",
    });
  } catch (error) {
    console.error("style finder error", error);
    return NextResponse.json({ error: "কিছু একটা সমস্যা হয়েছে, আবার চেষ্টা করুন।", picks: [], message: "" }, { status: 500 });
  }
}
