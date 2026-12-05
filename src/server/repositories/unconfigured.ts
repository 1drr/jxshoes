/**
 * Unconfigured repository set — the state when NO data backend is wired
 * (fresh JxShoes install before G2 supplies env / D1).
 *
 * Behavior contract:
 * - Reads resolve to empty/null (honest empty states, zero fabricated data).
 * - Auth resolves to "signed out"; sign-in fails with a clean error.
 * - Mutations fail with BackendNotConfiguredError so callers can surface a
 *   clear message instead of a stack trace.
 */
import type { Repositories } from "./types";

export class BackendNotConfiguredError extends Error {
  constructor() {
    super(
      "Data backend is not configured. Set the Supabase environment variables (interim) or deploy the D1 backend (G2)."
    );
    this.name = "BackendNotConfiguredError";
  }
}

const notConfigured = () => {
  throw new BackendNotConfiguredError();
};

export function unconfiguredRepositories(): Repositories {
  return {
    catalog: {
      listActiveProducts: async () => [],
      listAllProducts: async () => [],
      listProductIdCategories: async () => [],
      getProductBySlug: async () => null,
      insertProduct: notConfigured,
      updateProduct: notConfigured,
      deleteProduct: notConfigured,
      listProductCategoryIds: async () => [],
      setProductCategories: notConfigured,
      listCategoryPairs: async () => [],
      listCategories: async () => [],
      getCategoryById: async () => null,
      listActiveProductSlugs: async () => [],
      insertCategory: notConfigured,
      updateCategory: notConfigured,
      deleteCategory: notConfigured,
      listMediaUsage: async () => ({ productImages: [], categoryImages: [] }),
    },
    orders: {
      listOrders: async () => [],
      listOrderItems: async () => [],
      listAllOrderItems: async () => [],
      listOrderEvents: async () => [],
      getOrder: async () => null,
      updateOrder: notConfigured,
      placeOrder: notConfigured,
      checkCoupon: async () => ({ valid: false, discount: null, reason: "invalid" }),
      trackOrder: async () => null,
      deliveryPaymentInfo: async () => null,
      submitDeliveryPayment: notConfigured,
      getOrderForEmail: async () => null,
    },
    settings: {
      publicStoreSettings: async () => null,
      adminSettings: async () => null,
      updateSettings: notConfigured,
    },
    reviews: {
      productReviews: async () => [],
      latestReviews: async () => [],
      reviewStats: async () => null,
      productReviewStats: async () => ({ count: 0, avg: null }),
      listAdminReviews: async () => [],
      updateReview: notConfigured,
      deleteReview: notConfigured,
    },
    coupons: {
      listCoupons: async () => [],
      upsertCoupon: notConfigured,
      deleteCoupon: notConfigured,
    },
    users: {
      listTeam: async () => [],
      createTeamUser: notConfigured,
      setUserRole: notConfigured,
    },
    auth: {
      getSession: async () => null,
      signIn: notConfigured,
      signOut: async () => undefined,
      onAuthStateChange: () => () => undefined,
      hasRole: async () => false,
      getUserFromToken: async () => null,
    },
    media: {
      listStorage: async () => [],
      createSignedUrls: async () => new Map(),
      createSignedUrl: async () => null,
      removeStorage: notConfigured,
    },
  };
}
