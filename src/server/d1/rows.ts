/**
 * Row mappers — SQLite (INTEGER/JSON TEXT) → domain row types.
 *
 * The domain contract (src/server/repositories/types.ts) mirrors the old
 * Postgres shapes: booleans as boolean, arrays as string[], timestamps as
 * ISO strings, money as number. STRICT SQLite columns are INTEGER 0/1 and
 * JSON TEXT; these mappers are the single translation point (ADR-004).
 */
import { iso } from "./client";

// Domain row types (local copies of the stable contract — the Supabase
// generated types disappear in G2-9; shapes are identical).
export type Json = string | number | boolean | null | Json[] | { [key: string]: Json | undefined };

export interface ProductRow {
  id: string;
  name: string;
  slug: string;
  description: string;
  category_id: string | null;
  price: number;
  sale_price: number | null;
  sizes: string;
  colors: string;
  images: string;
  stock: number;
  featured: number;
  active: number;
  low_stock_threshold: number;
  size_chart: string | null;
  created_at: number;
}

export interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  image_url: string | null;
  sort_order: number;
  size_chart: string | null;
  created_at: number;
}

export interface OrderRow {
  id: string;
  order_number: number;
  customer_name: string;
  phone: string;
  address: string;
  area: string;
  inside_dhaka: number;
  note: string | null;
  subtotal: number;
  delivery_charge: number;
  discount_amount: number;
  coupon_code: string;
  total: number;
  status: string;
  payment_status: string;
  payment_sender: string | null;
  payment_submitted_at: number | null;
  confirmation_sms_sent_at: number | null;
  customer_email: string | null;
  created_at: number;
}

export interface OrderItemRow {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  size: string | null;
  color: string | null;
  unit_price: number;
  quantity: number;
}

export interface OrderEventRow {
  id: string;
  order_id: string;
  action: string;
  actor_email: string | null;
  created_at: number;
}

export interface CouponRow {
  id: string;
  code: string;
  type: string;
  value: number;
  min_subtotal: number;
  max_discount: number | null;
  usage_limit: number | null;
  used_count: number;
  expires_at: number | null;
  active: number;
  created_at: number;
}

export interface ReviewRow {
  id: string;
  product_id: string;
  rating: number;
  title: string;
  body: string;
  author_name: string;
  location: string;
  verified: number;
  approved: number;
  created_at: number;
}

export interface SettingsSqlRow {
  id: number;
  delivery_inside_dhaka: number;
  delivery_outside_dhaka: number;
  bkash_number: string;
  meta_pixel_id: string;
  updated_at: number;
}

// ── JSON TEXT helpers ──────────────────────────────────────────────────────

const parseJsonArray = (v: string | null | undefined): string[] => {
  if (!v) return [];
  try {
    const parsed = JSON.parse(v);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
};

const parseJsonObject = (v: string | null | undefined): Json | null => {
  if (!v) return null;
  try {
    return JSON.parse(v) as Json;
  } catch {
    return null;
  }
};

const serializeJson = (v: unknown): string =>
  v == null ? "[]" : JSON.stringify(Array.isArray(v) ? v : []);

const serializeJsonObject = (v: unknown): string | null => {
  if (v == null) return null;
  try {
    return JSON.stringify(v);
  } catch {
    return null;
  }
};

// ── Mappers (SQLite row → domain Row) ─────────────────────────────────────

export function toProduct(r: ProductRow) {
  return {
    id: r.id,
    name: r.name,
    slug: r.slug,
    description: r.description,
    category_id: r.category_id,
    price: r.price,
    sale_price: r.sale_price,
    sizes: parseJsonArray(r.sizes),
    colors: parseJsonArray(r.colors),
    images: parseJsonArray(r.images),
    stock: r.stock,
    featured: r.featured === 1,
    active: r.active === 1,
    created_at: iso(r.created_at),
    low_stock_threshold: r.low_stock_threshold,
    size_chart: parseJsonObject(r.size_chart),
  };
}

export function toCategory(r: CategoryRow) {
  return {
    id: r.id,
    name: r.name,
    slug: r.slug,
    image_url: r.image_url,
    sort_order: r.sort_order,
    created_at: iso(r.created_at),
    size_chart: parseJsonObject(r.size_chart),
  };
}

export function toOrder(r: OrderRow) {
  return {
    id: r.id,
    order_number: r.order_number,
    customer_name: r.customer_name,
    phone: r.phone,
    address: r.address,
    area: r.area,
    inside_dhaka: r.inside_dhaka === 1,
    note: r.note,
    subtotal: r.subtotal,
    delivery_charge: r.delivery_charge,
    discount_amount: r.discount_amount,
    coupon_code: r.coupon_code,
    total: r.total,
    status: r.status,
    payment_status: r.payment_status,
    payment_sender: r.payment_sender,
    payment_submitted_at: r.payment_submitted_at ? iso(r.payment_submitted_at) : null,
    confirmation_sms_sent_at: r.confirmation_sms_sent_at ? iso(r.confirmation_sms_sent_at) : null,
    customer_email: r.customer_email,
    created_at: iso(r.created_at),
  };
}

export function toOrderItem(r: OrderItemRow) {
  return {
    id: r.id,
    order_id: r.order_id,
    product_id: r.product_id,
    product_name: r.product_name,
    size: r.size,
    color: r.color,
    unit_price: r.unit_price,
    quantity: r.quantity,
  };
}

export function toOrderEvent(r: OrderEventRow) {
  return {
    id: r.id,
    order_id: r.order_id,
    action: r.action,
    actor_email: r.actor_email,
    created_at: iso(r.created_at),
  };
}

export function toCoupon(r: CouponRow) {
  return {
    id: r.id,
    code: r.code,
    type: r.type,
    value: r.value,
    min_subtotal: r.min_subtotal,
    max_discount: r.max_discount,
    usage_limit: r.usage_limit,
    used_count: r.used_count,
    expires_at: r.expires_at ? iso(r.expires_at) : null,
    active: r.active === 1,
    created_at: iso(r.created_at),
  };
}

export function toReview(r: ReviewRow) {
  return {
    id: r.id,
    product_id: r.product_id,
    rating: r.rating,
    title: r.title,
    body: r.body,
    author_name: r.author_name,
    location: r.location,
    verified: r.verified === 1,
    created_at: iso(r.created_at),
  };
}

// ── Domain → SQLite bind values (Insert/Update shapes) ────────────────────

export const arr = (v: string[] | null | undefined): string => serializeJson(v);
export const jsonObj = (v: unknown): string | null => serializeJsonObject(v);
export const bool = (v: boolean | null | undefined): number => (v == null ? 0 : v ? 1 : 0);
export const boolOrNull = (v: boolean | null | undefined): number | null =>
  v == null ? null : v ? 1 : 0;
