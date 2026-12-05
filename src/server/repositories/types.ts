/**
 * Repository layer — the data-provider contract for the whole app.
 *
 * UI and route code import ONLY from the facades (src/lib/store.ts,
 * src/lib/catalog.ts, src/lib/admin-data.ts, src/lib/auth.ts) and this
 * module's factory. No UI file may import a Supabase client directly.
 *
 * G2 (D1 port) swaps `supabase/*` implementations for D1-backed ones that
 * honor the same interfaces and the behavioral contract in
 * docs/agent/ENGINE_SPEC.md (server-authoritative money path, per-object
 * authorization, exact limits) — without touching a single UI file.
 *
 * Domain types are aliased from the generated Supabase schema today; they
 * are the STABLE contract (SQLite JSON columns must map onto the same
 * shapes: text[] → string[] via JSON, timestamptz → ISO strings).
 */
import type { Database } from "@/integrations/supabase/types";

// ── Domain row types (stable contract) ─────────────────────────────────────

export type Product = Database["public"]["Tables"]["products"]["Row"];
export type ProductInsert = Database["public"]["Tables"]["products"]["Insert"];
export type ProductUpdate = Database["public"]["Tables"]["products"]["Update"];
export type Category = Database["public"]["Tables"]["categories"]["Row"];
export type CategoryInsert = Database["public"]["Tables"]["categories"]["Insert"];
export type CategoryUpdate = Database["public"]["Tables"]["categories"]["Update"];
export type ProductCategoryPair = { product_id: string; category_id: string };
export type Order = Database["public"]["Tables"]["orders"]["Row"];
export type OrderUpdate = Database["public"]["Tables"]["orders"]["Update"];
export type OrderItem = Database["public"]["Tables"]["order_items"]["Row"];
export type OrderEvent = Database["public"]["Tables"]["order_events"]["Row"];
export type Coupon = Database["public"]["Tables"]["coupons"]["Row"];
export type Review = {
  id: string;
  product_id: string;
  rating: number;
  title: string;
  body: string;
  author_name: string;
  location: string;
  verified: boolean;
  created_at: string;
};
export type AdminReview = Review & { approved: boolean; products: { name: string; slug: string } | null };
export type ReviewWithProduct = Review & { products: { name: string; slug: string } | null };
export type SettingsRow = Database["public"]["Tables"]["settings"]["Row"];
export type PublicStoreSettings =
  Database["public"]["Functions"]["public_store_settings"]["Returns"][number];
export type ReviewStats = { total: number; avg_rating: number };
export type AppRole = "admin" | "moderator" | "user";
export type SessionInfo = {
  userId: string;
  email: string | null;
  accessToken: string | null;
};

// ── Result shapes ──────────────────────────────────────────────────────────

export type TrackedOrder = {
  order_number: number;
  status: string;
  placed_at: string;
};
export type DeliveryPaymentInfo = {
  order_number: number;
  delivery_charge: number;
  payment_status: string;
  bkash_number: string;
};
export type CouponCheckResult = {
  valid: boolean;
  discount: number | null;
  reason: "invalid" | "inactive" | "expired" | "usage_limit" | "min_subtotal" | "ok";
};
export type PlaceOrderInput = {
  name: string;
  phone: string;
  address: string;
  area: string;
  insideDhaka: boolean;
  note: string;
  email: string | null;
  couponCode: string | null;
  items: Array<{ product_id: string; quantity: number; size: string | null; color: string | null }>;
};
export type TeamMember = {
  id: string;
  email: string | null;
  fullName: string;
  createdAt: string;
  lastSignInAt: string | null;
  role: AppRole;
};
export type StorageAsset = {
  name: string;
  url: string;
  size: number;
};

/** Storage listing entry before URL signing. */
export interface StorageListEntry {
  name: string;
  size: number;
}

// ── Repository interfaces (the G2 contract) ────────────────────────────────

export interface CatalogRepository {
  /** Storefront: active products, newest first. */
  listActiveProducts(): Promise<Product[]>;
  /** Admin: all products (incl. inactive), newest first. */
  listAllProducts(): Promise<Product[]>;
  /** Minimal projection used for category badge counts. */
  listProductIdCategories(): Promise<Array<Pick<Product, "id" | "category_id">>>;
  getProductBySlug(slug: string): Promise<Product | null>;
  insertProduct(row: ProductInsert): Promise<{ id: string }>;
  updateProduct(id: string, patch: ProductUpdate): Promise<void>;
  deleteProduct(id: string): Promise<void>;
  listProductCategoryIds(productId: string): Promise<string[]>;
  /** Delta update of junction rows. */
  setProductCategories(productId: string, toAdd: string[], toRemove: string[]): Promise<void>;
  listCategoryPairs(): Promise<ProductCategoryPair[]>;
  /** Storefront + admin: categories ordered by sort_order. */
  listCategories(): Promise<Category[]>;
  getCategoryById(id: string): Promise<Pick<Category, "name" | "slug"> | null>;
  /** Sitemap: all active product slugs, paginated server-side. */
  listActiveProductSlugs(): Promise<string[]>;
  insertCategory(row: CategoryInsert): Promise<void>;
  updateCategory(id: string, patch: CategoryUpdate): Promise<void>;
  deleteCategory(id: string): Promise<void>;
  /** Media library usage: image URLs referenced by products/categories. */
  listMediaUsage(): Promise<{ productImages: string[]; categoryImages: string[] }>;
}

export interface OrdersRepository {
  /** Admin list, newest first. */
  listOrders(): Promise<Order[]>;
  listOrderItems(orderId: string): Promise<OrderItem[]>;
  listAllOrderItems(): Promise<OrderItem[]>;
  listOrderEvents(orderId: string): Promise<OrderEvent[]>;
  getOrder(id: string): Promise<Order | null>;
  updateOrder(id: string, patch: OrderUpdate): Promise<void>;
  /**
   * Money path (ENGINE_SPEC §2.1/2.2): server-authoritative validation,
   * pricing, stock reservation, coupon redemption — ONE transaction.
   * Returns the order number.
   */
  placeOrder(input: PlaceOrderInput): Promise<number>;
  /** Read-only coupon preview for checkout UI (ENGINE_SPEC §2.7). */
  checkCoupon(code: string, subtotal: number): Promise<CouponCheckResult>;
  /** Public tracking: order number + matching phone digits (ENGINE_SPEC §2.3). */
  trackOrder(orderNumber: number, phone: string): Promise<TrackedOrder | null>;
  /** Shopper-safe payment info after order#+phone match (ENGINE_SPEC §2.4). */
  deliveryPaymentInfo(orderNumber: number, phone: string): Promise<DeliveryPaymentInfo | null>;
  /** Manual bKash submission with BD mobile guard (ENGINE_SPEC §2.5). */
  submitDeliveryPayment(orderNumber: number, phone: string, sender: string): Promise<boolean>;
  /** Order email flow (server side): order + items for a verified requester. */
  getOrderForEmail(orderNumber: number, phone: string): Promise<
    | null
    | {
        id: string;
        order_number: number;
        customer_name: string;
        customer_email: string;
        phone: string;
        address: string;
        area: string;
        subtotal: number;
        delivery_charge: number;
        total: number;
        created_at: string;
        items: Array<{ product_name: string; size: string | null; quantity: number; unit_price: number }>;
      }
  >;
}

export interface SettingsRepository {
  /** Shopper-safe settings subset (ENGINE_SPEC §2.6 — no admin-only fields). */
  publicStoreSettings(): Promise<PublicStoreSettings | null>;
  /** Full settings row (admin only). */
  adminSettings(): Promise<SettingsRow | null>;
  /** Update money/logistics fields (admin only). */
  updateSettings(patch: Partial<SettingsRow>): Promise<void>;
}

export interface ReviewsRepository {
  productReviews(productId: string): Promise<Review[]>;
  latestReviews(limit: number): Promise<ReviewWithProduct[]>;
  /** Honest aggregate over approved reviews (ENGINE_SPEC §2.8). */
  reviewStats(): Promise<ReviewStats | null>;
  /** Per-product public (approved) review aggregate for PDP JSON-LD. */
  productReviewStats(productId: string): Promise<{ count: number; avg: number | null }>;
  listAdminReviews(): Promise<AdminReview[]>;
  /** Editable columns only (the products join is read-only). */
  updateReview(
    id: string,
    patch: Partial<Omit<AdminReview, "products" | "id" | "product_id" | "created_at">>,
  ): Promise<void>;
  deleteReview(id: string): Promise<void>;
}

/** Admin coupon draft — the full writeable row (id present → update). */
export type CouponDraft = {
  id?: string;
  code: string;
  type: string;
  value: number;
  min_subtotal: number;
  max_discount: number | null;
  usage_limit: number | null;
  expires_at: string | null;
  active: boolean;
};

export interface CouponsRepository {
  listCoupons(): Promise<Coupon[]>;
  upsertCoupon(draft: CouponDraft): Promise<void>;
  deleteCoupon(id: string): Promise<void>;
}

export interface UsersRepository {
  /** Admin team list (auth users + their single role). */
  listTeam(): Promise<TeamMember[]>;
  /** Create a team member (auth user + initial role row). */
  createTeamUser(
    email: string,
    password: string,
    fullName: string,
    role: AppRole,
  ): Promise<{ id: string; email: string | null }>;
  /** Promote/demote (never demotes the caller's own admin account). */
  setUserRole(userId: string, role: AppRole): Promise<void>;
}

export interface AuthRepository {
  /** Current session (client or server); null when signed out. */
  getSession(): Promise<SessionInfo | null>;
  signIn(email: string, password: string): Promise<SessionInfo>;
  signOut(): Promise<void>;
  /** Subscribe to session changes; returns an unsubscribe fn. */
  onAuthStateChange(callback: (session: SessionInfo | null) => void): () => void;
  /** Role check used by admin gates (ENGINE_SPEC §2.9). */
  hasRole(userId: string, role: AppRole): Promise<boolean>;
  /** Server-side bearer-token verification for API routes. */
  getUserFromToken(token: string): Promise<SessionInfo | null>;
}

export interface MediaRepository {
  /** List bucket objects (admin media library). */
  listStorage(limit: number): Promise<StorageListEntry[]>;
  createSignedUrls(paths: string[], expiresInSeconds: number): Promise<Map<string, string>>;
  createSignedUrl(path: string, expiresInSeconds: number): Promise<string | null>;
  removeStorage(paths: string[]): Promise<void>;
}

export interface Repositories {
  catalog: CatalogRepository;
  orders: OrdersRepository;
  settings: SettingsRepository;
  reviews: ReviewsRepository;
  coupons: CouponsRepository;
  users: UsersRepository;
  auth: AuthRepository;
  media: MediaRepository;
}
