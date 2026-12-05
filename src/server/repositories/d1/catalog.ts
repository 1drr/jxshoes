/**
 * D1 catalog repository — G2 port of the Supabase catalog surface.
 * Same interface, same row shapes; SQLite JSON columns mapped in rows.ts.
 * Authorization is NOT handled here (repository layer is data-only);
 * route guards enforce the public/admin split (ENGINE_SPEC §4).
 */
import type { D1Database } from "@cloudflare/workers-types";
import {
  arr,
  bool,
  jsonObj,
  toCategory,
  toProduct,
  type CategoryRow,
  type ProductRow,
} from "../../d1/rows";
import type { CatalogRepository, CategoryInsert, CategoryUpdate, ProductInsert, ProductUpdate } from "../types";
import { uuid } from "../util";

const PRODUCT_COLS = `id, name, slug, description, category_id, price, sale_price, sizes, colors, images, stock, featured, active, low_stock_threshold, size_chart, created_at`;
const CATEGORY_COLS = `id, name, slug, image_url, sort_order, size_chart, created_at`;

export function d1CatalogRepository(db: D1Database): CatalogRepository {
  return {
    async listActiveProducts() {
      const { results } = await db
        .prepare(`SELECT ${PRODUCT_COLS} FROM products WHERE active = 1 ORDER BY created_at DESC`)
        .all<ProductRow>();
      return (results ?? []).map(toProduct);
    },

    async listAllProducts() {
      const { results } = await db
        .prepare(`SELECT ${PRODUCT_COLS} FROM products ORDER BY created_at DESC`)
        .all<ProductRow>();
      return (results ?? []).map(toProduct);
    },

    async listProductIdCategories() {
      const { results } = await db
        .prepare(`SELECT id, category_id FROM products`)
        .all<Pick<ProductRow, "id" | "category_id">>();
      return (results ?? []).map((r) => ({ id: r.id, category_id: r.category_id }));
    },

    async getProductBySlug(slug) {
      const row = await db
        .prepare(`SELECT ${PRODUCT_COLS} FROM products WHERE slug = ?`)
        .bind(slug)
        .first<ProductRow>();
      return row ? toProduct(row) : null;
    },

    async insertProduct(row: ProductInsert) {
      const id = row.id ?? uuid();
      await db
        .prepare(
          `INSERT INTO products (id, name, slug, description, category_id, price, sale_price, sizes, colors, images, stock, featured, active, low_stock_threshold, size_chart)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          id,
          row.name,
          row.slug,
          row.description ?? "",
          row.category_id ?? null,
          row.price,
          row.sale_price ?? null,
          arr(row.sizes ?? []),
          arr(row.colors ?? []),
          arr(row.images ?? []),
          row.stock ?? 100,
          bool(row.featured ?? false),
          bool(row.active ?? true),
          row.low_stock_threshold ?? 10,
          jsonObj(row.size_chart ?? null),
        )
        .run();
      return { id };
    },

    async updateProduct(id, patch: ProductUpdate) {
      // Whitelisted dynamic UPDATE — column names come from this map only.
      const sets: string[] = [];
      const vals: unknown[] = [];
      const map: Array<[keyof ProductUpdate, string, (v: never) => unknown]> = [
        ["name", "name", (v) => v as string],
        ["slug", "slug", (v) => v as string],
        ["description", "description", (v) => v as string],
        ["category_id", "category_id", (v) => v as string | null],
        ["price", "price", (v) => v as number],
        ["sale_price", "sale_price", (v) => v as number | null],
        ["sizes", "sizes", (v) => arr(v as string[] | null)],
        ["colors", "colors", (v) => arr(v as string[] | null)],
        ["images", "images", (v) => arr(v as string[] | null)],
        ["stock", "stock", (v) => v as number],
        ["featured", "featured", (v) => bool(v as boolean | null)],
        ["active", "active", (v) => bool(v as boolean | null)],
        ["low_stock_threshold", "low_stock_threshold", (v) => v as number],
        ["size_chart", "size_chart", (v) => jsonObj(v)],
      ];
      for (const [key, col, conv] of map) {
        const value = patch[key];
        if (value !== undefined) {
          sets.push(`${col} = ?`);
          vals.push(conv(value as never));
        }
      }
      if (!sets.length) return;
      vals.push(id);
      await db
        .prepare(`UPDATE products SET ${sets.join(", ")} WHERE id = ?`)
        .bind(...vals)
        .run();
    },

    async deleteProduct(id) {
      await db.batch([
        db.prepare(`DELETE FROM product_categories WHERE product_id = ?`).bind(id),
        db.prepare(`DELETE FROM products WHERE id = ?`).bind(id),
      ]);
    },

    async listProductCategoryIds(productId) {
      const { results } = await db
        .prepare(`SELECT category_id FROM product_categories WHERE product_id = ?`)
        .bind(productId)
        .all<{ category_id: string }>();
      return (results ?? []).map((r) => r.category_id);
    },

    async setProductCategories(productId, toAdd, toRemove) {
      const stmts: ReturnType<D1Database["prepare"]>[] = [];
      if (toRemove.length) {
        stmts.push(
          db
            .prepare(
              `DELETE FROM product_categories WHERE product_id = ? AND category_id IN (${toRemove.map(() => "?").join(",")})`,
            )
            .bind(productId, ...toRemove),
        );
      }
      for (const cid of toAdd) {
        stmts.push(
          db
            .prepare(
              `INSERT INTO product_categories (product_id, category_id) VALUES (?, ?) ON CONFLICT DO NOTHING`,
            )
            .bind(productId, cid),
        );
      }
      if (stmts.length) await db.batch(stmts);
    },

    async listCategoryPairs() {
      const { results } = await db
        .prepare(`SELECT product_id, category_id FROM product_categories`)
        .all<{ product_id: string; category_id: string }>();
      return results ?? [];
    },

    async listCategories() {
      const { results } = await db
        .prepare(`SELECT ${CATEGORY_COLS} FROM categories ORDER BY sort_order ASC`)
        .all<CategoryRow>();
      return (results ?? []).map(toCategory);
    },

    async getCategoryById(id) {
      const row = await db
        .prepare(`SELECT name, slug FROM categories WHERE id = ?`)
        .bind(id)
        .first<{ name: string; slug: string }>();
      return row ?? null;
    },

    async listActiveProductSlugs() {
      const { results } = await db
        .prepare(`SELECT slug FROM products WHERE active = 1`)
        .all<{ slug: string }>();
      return (results ?? []).map((r) => r.slug);
    },

    async insertCategory(row: CategoryInsert) {
      await db
        .prepare(
          `INSERT INTO categories (id, name, slug, image_url, sort_order, size_chart) VALUES (?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          row.id ?? uuid(),
          row.name,
          row.slug,
          row.image_url ?? null,
          row.sort_order ?? 0,
          jsonObj(row.size_chart ?? null),
        )
        .run();
    },

    async updateCategory(id, patch: CategoryUpdate) {
      const sets: string[] = [];
      const vals: unknown[] = [];
      if (patch.name !== undefined) {
        sets.push("name = ?");
        vals.push(patch.name);
      }
      if (patch.slug !== undefined) {
        sets.push("slug = ?");
        vals.push(patch.slug);
      }
      if (patch.image_url !== undefined) {
        sets.push("image_url = ?");
        vals.push(patch.image_url);
      }
      if (patch.sort_order !== undefined) {
        sets.push("sort_order = ?");
        vals.push(patch.sort_order);
      }
      if (patch.size_chart !== undefined) {
        sets.push("size_chart = ?");
        vals.push(jsonObj(patch.size_chart));
      }
      if (!sets.length) return;
      vals.push(id);
      await db
        .prepare(`UPDATE categories SET ${sets.join(", ")} WHERE id = ?`)
        .bind(...vals)
        .run();
    },

    async deleteCategory(id) {
      await db
        .prepare(`DELETE FROM categories WHERE id = ?`)
        .bind(id)
        .run();
    },

    async listMediaUsage() {
      const [products, categories] = await Promise.all([
        db.prepare(`SELECT images FROM products`).all<{ images: string }>(),
        db.prepare(`SELECT image_url FROM categories WHERE image_url IS NOT NULL`).all<{ image_url: string }>(),
      ]);
      const productImages = (products.results ?? []).flatMap((r) => {
        try {
          const v = JSON.parse(r.images);
          return Array.isArray(v) ? v.map(String) : [];
        } catch {
          return [];
        }
      });
      const categoryImages = (categories.results ?? []).map((r) => r.image_url);
      return { productImages, categoryImages };
    },
  };
}
