/**
 * HTTP repository set — the browser-side implementation used when data must
 * flow through the API routes (no direct DB access from the client, the
 * Cloudflare-only replacement for the Supabase anon client).
 *
 * Same interfaces as the D1 server implementations; every call hits an
 * internal route. State-changing calls carry the `X-JxShoes-Api` header
 * (cross-origin requests cannot add custom headers without a CORS
 * preflight, which the routes never grant → CSRF defense alongside the
 * SameSite=Lax session cookie).
 */
import type {
  AdminReview,
  AppRole,
  CatalogRepository,
  Category,
  CategoryInsert,
  CategoryUpdate,
  Coupon,
  CouponCheckResult,
  CouponDraft,
  DeliveryPaymentInfo,
  MediaRepository,
  Order,
  OrderEvent,
  OrderItem,
  OrdersRepository,
  PlaceOrderInput,
  Product,
  ProductCategoryPair,
  ProductInsert,
  ProductUpdate,
  Repositories,
  ReviewStats,
  ReviewWithProduct,
  SessionInfo,
  SettingsRow,
  StorageListEntry,
  TeamMember,
  TrackedOrder,
} from "../types";

const API_HEADER = { "X-JxShoes-Api": "1" } as Record<string, string>;

export class ApiError extends Error {
  status: number;
  code: string | null;
  constructor(status: number, message: string, code: string | null = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.name = "ApiError";
  }
}

async function api<T>(
  path: string,
  init: { method?: string; body?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
  const method = init.method ?? "GET";
  const headers: Record<string, string> = { ...API_HEADER };
  if (init.body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(path, {
    method,
    headers,
    credentials: "same-origin",
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    signal: init.signal,
  });
  if (!res.ok) {
    const json = (await res.json().catch(() => null)) as { error?: string; code?: string } | null;
    throw new ApiError(res.status, json?.error ?? `Request failed (${res.status})`, json?.code ?? null);
  }
  return (await res.json()) as T;
}

// ── Auth (browser) ─────────────────────────────────────────────────────────

const AUTH_BROADCAST = "jxshoes-auth";
let cachedSession: (SessionInfo & { role?: string }) | null | undefined;

async function fetchSession(): Promise<(SessionInfo & { role?: string; mustChangePassword?: boolean }) | null> {
  try {
    const s = await api<SessionInfo & { role?: string; mustChangePassword?: boolean } | { session: null }>(
      "/api/auth/session",
    );
    cachedSession = s && "userId" in s ? s : null;
    return cachedSession;
  } catch {
    cachedSession = null;
    return null;
  }
}

function broadcastAuth() {
  try {
    localStorage.setItem(AUTH_BROADCAST, String(Date.now()));
  } catch {
    /* private mode */
  }
}

const authRepository = {
  async getSession(): Promise<SessionInfo | null> {
    if (cachedSession === undefined) return fetchSession();
    return cachedSession;
  },

  async signIn(email: string, password: string, totpCode?: string): Promise<SessionInfo> {
    const s = await api<SessionInfo & { role?: string }>("/api/auth/login", {
      method: "POST",
      body: { email, password, totpCode },
    });
    cachedSession = s;
    broadcastAuth();
    return s;
  },

  async signOut(): Promise<void> {
    try {
      await api("/api/auth/logout", { method: "POST" });
    } finally {
      cachedSession = null;
      broadcastAuth();
    }
  },

  onAuthStateChange(callback: (session: SessionInfo | null) => void): () => void {
    const handler = () => void fetchSession().then(callback);
    try {
      window.addEventListener("storage", handler);
    } catch {
      /* SSR guard */
    }
    void fetchSession().then(callback);
    return () => {
      try {
        window.removeEventListener("storage", handler);
      } catch {
        /* SSR guard */
      }
    };
  },

  async hasRole(_userId: string, role: AppRole): Promise<boolean> {
    const s = cachedSession ?? (await fetchSession());
    return s?.role === role;
  },

  async getUserFromToken(_token: string): Promise<SessionInfo | null> {
    // Server-side only helper; browsers authenticate via the cookie.
    return null;
  },
};

// ── Storefront reads (public) ──────────────────────────────────────────────

const catalogRepository: CatalogRepository = {
  async listActiveProducts(): Promise<Product[]> {
    return api("/api/store/catalog?type=products");
  },
  async listAllProducts(): Promise<Product[]> {
    return api("/api/admin/products");
  },
  async listProductIdCategories(): Promise<Array<Pick<Product, "id" | "category_id">>> {
    return api("/api/store/catalog?type=id_category");
  },
  async getProductBySlug(slug: string): Promise<Product | null> {
    return api(`/api/store/product/${encodeURIComponent(slug)}`);
  },
  async insertProduct(row: ProductInsert): Promise<{ id: string }> {
    return api("/api/admin/products", { method: "POST", body: row });
  },
  async updateProduct(id: string, patch: ProductUpdate): Promise<void> {
    await api("/api/admin/products", { method: "PATCH", body: { id, patch } });
  },
  async deleteProduct(id: string): Promise<void> {
    await api(`/api/admin/products?id=${encodeURIComponent(id)}`, { method: "DELETE" });
  },
  async listProductCategoryIds(productId: string): Promise<string[]> {
    return api(`/api/admin/products?categories=${encodeURIComponent(productId)}`);
  },
  async setProductCategories(productId: string, toAdd: string[], toRemove: string[]): Promise<void> {
    await api("/api/admin/products/categories", { method: "POST", body: { productId, toAdd, toRemove } });
  },
  async listCategoryPairs(): Promise<ProductCategoryPair[]> {
    return api("/api/store/catalog?type=pairs");
  },
  async listCategories(): Promise<Category[]> {
    return api("/api/store/catalog?type=categories");
  },
  async getCategoryById(id: string): Promise<Pick<Category, "name" | "slug"> | null> {
    return api(`/api/store/catalog?category=${encodeURIComponent(id)}`);
  },
  async listActiveProductSlugs(): Promise<string[]> {
    return api("/api/store/catalog?type=slugs");
  },
  async insertCategory(row: CategoryInsert): Promise<void> {
    await api("/api/admin/categories", { method: "POST", body: row });
  },
  async updateCategory(id: string, patch: CategoryUpdate): Promise<void> {
    await api("/api/admin/categories", { method: "PATCH", body: { id, patch } });
  },
  async deleteCategory(id: string): Promise<void> {
    await api(`/api/admin/categories?id=${encodeURIComponent(id)}`, { method: "DELETE" });
  },
  async listMediaUsage(): Promise<{ productImages: string[]; categoryImages: string[] }> {
    return api("/api/admin/media?usage=1");
  },
};

// ── Orders (public money path + admin surface) ─────────────────────────────

const ordersRepository: OrdersRepository = {
  async listOrders(): Promise<Order[]> {
    return api("/api/admin/orders");
  },
  async listOrderItems(orderId: string): Promise<OrderItem[]> {
    return api(`/api/admin/orders?items=${encodeURIComponent(orderId)}`);
  },
  async listAllOrderItems(): Promise<OrderItem[]> {
    return api("/api/admin/orders?all_items=1");
  },
  async listOrderEvents(orderId: string): Promise<OrderEvent[]> {
    return api(`/api/admin/orders?events=${encodeURIComponent(orderId)}`);
  },
  async getOrder(id: string): Promise<Order | null> {
    return api(`/api/admin/orders?id=${encodeURIComponent(id)}`);
  },
  async updateOrder(id: string, patch: Partial<Order>): Promise<void> {
    await api("/api/admin/orders", { method: "PATCH", body: { id, patch } });
  },
  async placeOrder(input: PlaceOrderInput): Promise<number> {
    const res = await api<{ orderNumber: number }>("/api/orders", { method: "POST", body: input });
    return res.orderNumber;
  },
  async checkCoupon(code: string, subtotal: number): Promise<CouponCheckResult> {
    return api("/api/coupons/check", { method: "POST", body: { code, subtotal } });
  },
  async trackOrder(orderNumber: number, phone: string): Promise<TrackedOrder | null> {
    return api("/api/track-order", { method: "POST", body: { orderNumber, phone } });
  },
  async deliveryPaymentInfo(orderNumber: number, phone: string): Promise<DeliveryPaymentInfo | null> {
    return api("/api/delivery-payment", { method: "POST", body: { mode: "info", orderNumber, phone } });
  },
  async submitDeliveryPayment(orderNumber: number, phone: string, sender: string): Promise<boolean> {
    const res = await api<{ ok: boolean }>("/api/delivery-payment", {
      method: "POST",
      body: { mode: "submit", orderNumber, phone, sender },
    });
    return res.ok;
  },
  async getOrderForEmail(): Promise<null> {
    // Server-only flow (order-email route reads D1 directly); never called
    // from the browser implementation.
    return null;
  },
};

// ── Settings / reviews / coupons (public reads + admin writes) ────────────

const settingsRepository = {
  async publicStoreSettings() {
    return api("/api/public/settings") as Promise<unknown> as Promise<
      import("../types").PublicStoreSettings | null
    >;
  },
  async adminSettings(): Promise<SettingsRow | null> {
    return api("/api/admin/settings");
  },
  async updateSettings(patch: Partial<SettingsRow>): Promise<void> {
    await api("/api/admin/settings", { method: "PUT", body: patch });
  },
};

const reviewsRepository = {
  async productReviews(productId: string) {
    return api<import("../types").Review[]>(`/api/store/reviews?product=${encodeURIComponent(productId)}`);
  },
  async latestReviews(limit: number): Promise<ReviewWithProduct[]> {
    return api(`/api/store/reviews?latest=${limit}`);
  },
  async reviewStats(): Promise<ReviewStats | null> {
    return api("/api/store/reviews?stats=1");
  },
  async productReviewStats(productId: string) {
    return api<{ count: number; avg: number | null }>(
      `/api/store/reviews?product_stats=${encodeURIComponent(productId)}`,
    );
  },
  async listAdminReviews(): Promise<AdminReview[]> {
    return api("/api/admin/reviews");
  },
  async updateReview(
    id: string,
    patch: Partial<Omit<AdminReview, "products" | "id" | "product_id" | "created_at">>,
  ): Promise<void> {
    await api("/api/admin/reviews", { method: "PATCH", body: { id, patch } });
  },
  async deleteReview(id: string): Promise<void> {
    await api(`/api/admin/reviews?id=${encodeURIComponent(id)}`, { method: "DELETE" });
  },
};

const couponsRepository = {
  async listCoupons(): Promise<Coupon[]> {
    return api("/api/admin/coupons");
  },
  async upsertCoupon(draft: CouponDraft): Promise<void> {
    await api("/api/admin/coupons", { method: "POST", body: draft });
  },
  async deleteCoupon(id: string): Promise<void> {
    await api(`/api/admin/coupons?id=${encodeURIComponent(id)}`, { method: "DELETE" });
  },
};

const usersRepository = {
  async listTeam(): Promise<TeamMember[]> {
    const res = await api<{ users: TeamMember[] }>("/api/admin/users");
    return res.users ?? [];
  },
  async createTeamUser(
    email: string,
    password: string,
    fullName: string,
    role: AppRole,
  ): Promise<{ id: string; email: string | null }> {
    const res = await api<{ user: { id: string; email: string | null } }>("/api/admin/users", {
      method: "POST",
      body: { email, tempPassword: password, fullName, role },
    });
    return res.user;
  },
  async setUserRole(userId: string, role: AppRole): Promise<void> {
    await api("/api/admin/users", { method: "PATCH", body: { userId, role } });
  },
};

const mediaRepository: MediaRepository = {
  async listStorage(limit: number): Promise<StorageListEntry[]> {
    return api(`/api/admin/media?list=${limit}`);
  },
  async createSignedUrls(paths: string[], _expiresInSeconds: number): Promise<Map<string, string>> {
    const res = await api<{ urls: Array<[string, string]> }>("/api/admin/media", {
      method: "POST",
      body: { mode: "urls", paths },
    });
    return new Map(res.urls);
  },
  async createSignedUrl(path: string, _expiresInSeconds: number): Promise<string | null> {
    const res = await api<{ url: string | null }>(
      `/api/admin/media?url=${encodeURIComponent(path)}`,
    );
    return res.url;
  },
  async removeStorage(paths: string[]): Promise<void> {
    await api("/api/admin/media", { method: "POST", body: { mode: "remove", paths } });
  },
};

export function httpRepositories(): Repositories {
  return {
    catalog: catalogRepository,
    orders: ordersRepository,
    settings: settingsRepository as Repositories["settings"],
    reviews: reviewsRepository as Repositories["reviews"],
    coupons: couponsRepository,
    users: usersRepository,
    auth: authRepository as Repositories["auth"],
    media: mediaRepository,
  };
}
