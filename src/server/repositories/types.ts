/**
 * Repository layer — the data-provider contract for the whole app.
 *
 * UI and route code import ONLY from the facades (src/lib/store.ts,
 * src/lib/catalog.ts, src/lib/admin-data.ts, src/lib/auth.ts) and this
 * module's factory. The D1 implementation (src/server/repositories/d1)
 * honors the behavioral contract of the source engine: server-
 * authoritative money path, per-object authorization, exact limits
 * (docs/adr/ADR-004-g2-d1-moneypath.md).
 *
 * Domain types are defined HERE (G2-9: the generated schema of the legacy
 * hosted provider is gone). SQLite JSON columns map onto the same shapes:
 * text[] → string[] via JSON, timestamptz → ISO strings, money → INTEGER
 * BDT taka surfaced as number.
 */

// ── JSON value tree (size charts and other jsonb-ish columns) ──────────────
export type Json = string | number | boolean | null | Json[] | { [key: string]: Json | undefined };

// ── Domain row types (stable contract) ─────────────────────────────────────

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  category_id: string | null;
  price: number;
  sale_price: number | null;
  sizes: string[];
  colors: string[];
  images: string[];
  stock: number;
  featured: boolean;
  active: boolean;
  created_at: string;
  low_stock_threshold: number;
  size_chart: Json | null;
}
export interface ProductInsert {
  id?: string;
  name: string;
  slug: string;
  description?: string;
  category_id?: string | null;
  price: number;
  sale_price?: number | null;
  sizes?: string[];
  colors?: string[];
  images?: string[];
  stock?: number;
  featured?: boolean;
  active?: boolean;
  low_stock_threshold?: number;
  size_chart?: Json | null;
}
export interface ProductUpdate {
  name?: string;
  slug?: string;
  description?: string;
  category_id?: string | null;
  price?: number;
  sale_price?: number | null;
  sizes?: string[] | null;
  colors?: string[] | null;
  images?: string[] | null;
  stock?: number;
  featured?: boolean | null;
  active?: boolean | null;
  low_stock_threshold?: number;
  size_chart?: Json | null;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  image_url: string | null;
  sort_order: number;
  created_at: string;
  size_chart: Json | null;
}
export interface CategoryInsert {
  id?: string;
  name: string;
  slug: string;
  image_url?: string | null;
  sort_order?: number;
  size_chart?: Json | null;
}
export interface CategoryUpdate {
  name?: string;
  slug?: string;
  image_url?: string | null;
  sort_order?: number;
  size_chart?: Json | null;
}
export type ProductCategoryPair = { product_id: string; category_id: string };

export interface Order {
  id: string;
  order_number: number;
  customer_name: string;
  phone: string;
  address: string;
  area: string;
  inside_dhaka: boolean;
  note: string | null;
  subtotal: number;
  delivery_charge: number;
  discount_amount: number;
  coupon_code: string;
  total: number;
  status: string;
  payment_status: string;
  payment_sender: string | null;
  payment_submitted_at: string | null;
  confirmation_sms_sent_at: string | null;
  customer_email: string | null;
  created_at: string;
}
export interface OrderUpdate {
  status?: string;
  payment_status?: string;
  payment_sender?: string | null;
  note?: string | null;
  confirmation_sms_sent_at?: string | null;
  payment_submitted_at?: string | null;
}
export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  size: string | null;
  color: string | null;
  unit_price: number;
  quantity: number;
}
export interface OrderEvent {
  id: string;
  order_id: string;
  action: string;
  actor_email: string | null;
  created_at: string;
}
export interface Coupon {
  id: string;
  code: string;
  type: string;
  value: number;
  min_subtotal: number;
  max_discount: number | null;
  usage_limit: number | null;
  used_count: number;
  expires_at: string | null;
  active: boolean;
  created_at: string;
}
export interface Review {
  id: string;
  product_id: string;
  rating: number;
  title: string;
  body: string;
  author_name: string;
  location: string;
  verified: boolean;
  created_at: string;
}
export type AdminReview = Review & { approved: boolean; products: { name: string; slug: string } | null };
export type ReviewWithProduct = Review & { products: { name: string; slug: string } | null };

export interface SettingsRow {
  id: number;
  delivery_inside_dhaka: number;
  delivery_outside_dhaka: number;
  bkash_number: string;
  meta_pixel_id: string;
  brand_name: string;
  tagline: string;
  hotline_phone: string;
  contact_email: string;
  shop_address: string;
  business_hours: string;
  whatsapp_number: string;
  facebook_username: string;
  instagram_username: string;
  tiktok_username: string;
  logo_url: string;
  favicon_url: string;
  default_og_url: string;
  hero_media_url: string;
  hero_media_type: string;
  invoice_signature_url: string;
  gsc_verification: string;
  updated_at: string;
}

export interface PublicStoreSettings {
  delivery_inside_dhaka: number;
  delivery_outside_dhaka: number;
  meta_pixel_id: string;
  brand_name: string;
  tagline: string;
  hotline_phone: string;
  contact_email: string;
  shop_address: string;
  business_hours: string;
  whatsapp_number: string;
  facebook_username: string;
  instagram_username: string;
  tiktok_username: string;
  logo_url: string;
  favicon_url: string;
  default_og_url: string;
  hero_media_url: string;
  hero_media_type: string;
  gsc_verification: string;
}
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

/** Storage listing entry before URL resolution. */
export interface StorageListEntry {
  name: string;
  size: number;
}

// ── Repository interfaces (the engine contract) ────────────────────────────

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
  /** Read-only coupon preview for checkout UI. */
  checkCoupon(code: string, subtotal: number): Promise<CouponCheckResult>;
  /** Public tracking: order number + matching phone digits. */
  trackOrder(orderNumber: number, phone: string): Promise<TrackedOrder | null>;
  /** Shopper-safe payment info after order#+phone match. */
  deliveryPaymentInfo(orderNumber: number, phone: string): Promise<DeliveryPaymentInfo | null>;
  /** Manual bKash submission with BD mobile guard. */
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
  /** Shopper-safe settings subset (19 public fields, no admin-only data). */
  publicStoreSettings(): Promise<PublicStoreSettings | null>;
  /** Full settings row (admin only). */
  adminSettings(): Promise<SettingsRow | null>;
  /** Update money/logistics + brand fields (admin only). */
  updateSettings(patch: Partial<SettingsRow>): Promise<void>;
}

export interface ReviewsRepository {
  productReviews(productId: string): Promise<Review[]>;
  latestReviews(limit: number): Promise<ReviewWithProduct[]>;
  /** Honest aggregate over approved reviews. */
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
  /** Admin team list (users + their single role). */
  listTeam(): Promise<TeamMember[]>;
  /** Create a team member (account + initial role row). */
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
  /** Role check used by admin gates. */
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
