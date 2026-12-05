/**
 * D1 reviews + coupons repositories.
 * Public reads see approved rows only; aggregates are real COUNT/AVG
 * (never fabricated — AGENTS.md rule 14).
 */
import type { D1Database } from "@cloudflare/workers-types";
import { iso } from "../../d1/client";
import { toCoupon, toReview, type CouponRow, type ReviewRow } from "../../d1/rows";
import type { CouponDraft, CouponsRepository, ReviewsRepository } from "../types";
import { uuid } from "../util";

export function d1ReviewsRepository(db: D1Database): ReviewsRepository {
  return {
    async productReviews(productId) {
      const { results } = await db
        .prepare(`SELECT * FROM reviews WHERE product_id = ? AND approved = 1 ORDER BY created_at DESC`)
        .bind(productId)
        .all<ReviewRow>();
      return (results ?? []).map(toReview);
    },

    async latestReviews(limit) {
      const { results } = await db
        .prepare(
          `SELECT r.*, p.name AS product_name, p.slug AS product_slug FROM reviews r
           JOIN products p ON p.id = r.product_id
           WHERE r.approved = 1 ORDER BY r.created_at DESC LIMIT ?`,
        )
        .bind(limit)
        .all<ReviewRow & { product_name: string; product_slug: string }>();
      return (results ?? []).map((r) => ({
        ...toReview(r),
        products: { name: r.product_name, slug: r.product_slug },
      }));
    },

    async reviewStats() {
      const row = await db
        .prepare(`SELECT COUNT(*) AS total, ROUND(AVG(rating), 1) AS avg_rating FROM reviews WHERE approved = 1`)
        .first<{ total: number; avg_rating: number | null }>();
      if (!row || !row.total) return null;
      return { total: row.total, avg_rating: row.avg_rating ?? 0 };
    },

    async productReviewStats(productId) {
      const row = await db
        .prepare(`SELECT COUNT(*) AS count, ROUND(AVG(rating), 1) AS avg FROM reviews WHERE product_id = ? AND approved = 1`)
        .bind(productId)
        .first<{ count: number; avg: number | null }>();
      return { count: row?.count ?? 0, avg: row?.avg ?? null };
    },

    async listAdminReviews() {
      const { results } = await db
        .prepare(
          `SELECT r.*, p.name AS product_name, p.slug AS product_slug FROM reviews r
           LEFT JOIN products p ON p.id = r.product_id
           ORDER BY r.created_at DESC`,
        )
        .all<ReviewRow & { product_name: string | null; product_slug: string | null }>();
      return (results ?? []).map((r) => ({
        ...toReview(r),
        approved: r.approved === 1,
        products: r.product_name && r.product_slug ? { name: r.product_name, slug: r.product_slug } : null,
      }));
    },

    async updateReview(id, patch) {
      const sets: string[] = [];
      const vals: unknown[] = [];
      if (patch.rating !== undefined) {
        sets.push("rating = ?");
        vals.push(patch.rating);
      }
      if (patch.title !== undefined) {
        sets.push("title = ?");
        vals.push(patch.title);
      }
      if (patch.body !== undefined) {
        sets.push("body = ?");
        vals.push(patch.body);
      }
      if (patch.author_name !== undefined) {
        sets.push("author_name = ?");
        vals.push(patch.author_name);
      }
      if (patch.location !== undefined) {
        sets.push("location = ?");
        vals.push(patch.location);
      }
      if (patch.verified !== undefined) {
        sets.push("verified = ?");
        vals.push(patch.verified ? 1 : 0);
      }
      if (patch.approved !== undefined) {
        sets.push("approved = ?");
        vals.push(patch.approved ? 1 : 0);
      }
      if (!sets.length) return;
      vals.push(id);
      await db.prepare(`UPDATE reviews SET ${sets.join(", ")} WHERE id = ?`).bind(...vals).run();
    },

    async deleteReview(id) {
      await db.prepare(`DELETE FROM reviews WHERE id = ?`).bind(id).run();
    },
  };
}

export function d1CouponsRepository(db: D1Database): CouponsRepository {
  return {
    async listCoupons() {
      const { results } = await db
        .prepare(`SELECT * FROM coupons ORDER BY created_at DESC`)
        .all<CouponRow>();
      return (results ?? []).map(toCoupon);
    },

    async upsertCoupon(draft: CouponDraft) {
      const code = draft.code.trim().toUpperCase();
      if (!/^[A-Z0-9_-]{3,30}$/.test(code)) {
        throw new Error("Coupon code must be 3-30 characters of A-Z, 0-9, _ or -.");
      }
      if (draft.type !== "percent" && draft.type !== "fixed") {
        throw new Error("Coupon type must be percent or fixed.");
      }
      if (!(draft.value > 0) || (draft.type === "percent" && draft.value > 100)) {
        throw new Error("Invalid coupon value.");
      }
      const expires = draft.expires_at ? Math.floor(new Date(draft.expires_at).getTime() / 1000) : null;
      const row = [
        code,
        draft.type,
        Math.round(draft.value),
        Math.round(draft.min_subtotal || 0),
        draft.max_discount != null ? Math.round(draft.max_discount) : null,
        draft.usage_limit != null ? Math.round(draft.usage_limit) : null,
        expires,
        draft.active ? 1 : 0,
      ];
      if (draft.id) {
        await db
          .prepare(
            `UPDATE coupons SET code = ?, type = ?, value = ?, min_subtotal = ?, max_discount = ?, usage_limit = ?, expires_at = ?, active = ? WHERE id = ?`,
          )
          .bind(...row, draft.id)
          .run();
      } else {
        await db
          .prepare(
            `INSERT INTO coupons (id, code, type, value, min_subtotal, max_discount, usage_limit, expires_at, active, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .bind(uuid(), ...row, Math.floor(Date.now() / 1000))
          .run();
      }
    },

    async deleteCoupon(id) {
      await db.prepare(`DELETE FROM coupons WHERE id = ?`).bind(id).run();
    },
  };
}

// iso is used by coupon expires_at conversions through toCoupon; keep the
// import referenced for clarity even when types narrow it away.
void iso;
