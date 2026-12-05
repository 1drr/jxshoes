/**
 * Admin data facade — typed CRUD functions for the admin console.
 * The ONLY data surface admin pages may touch. Delegates to the repository
 * layer; G2 swaps the implementation without touching these pages.
 */
import { getRepositories } from "@/server/repositories";
import type {
  AdminReview,
  Category,
  CategoryInsert,
  CategoryUpdate,
  Coupon,
  CouponDraft,
  Order,
  OrderEvent,
  OrderItem,
  Product,
  ProductInsert,
  ProductUpdate,
  SettingsRow,
  StorageListEntry,
  TeamMember,
  AppRole,
} from "@/server/repositories/types";

export type {
  AdminReview,
  Category,
  Coupon,
  CouponDraft,
  Order,
  OrderEvent,
  OrderItem,
  Product,
  SettingsRow,
  StorageListEntry,
  TeamMember,
  AppRole,
};

const repo = async () => getRepositories();

// ── Products ───────────────────────────────────────────────────────────────

export const adminListProducts = async (): Promise<Product[]> => (await repo()).catalog.listAllProducts();

export const adminListProductIdCategories = async (): Promise<
  Array<Pick<Product, "id" | "category_id">>
> => (await repo()).catalog.listProductIdCategories();

export const adminUpdateProduct = async (id: string, patch: ProductUpdate): Promise<void> =>
  (await repo()).catalog.updateProduct(id, patch);

export const adminInsertProduct = async (row: ProductInsert): Promise<{ id: string }> =>
  (await repo()).catalog.insertProduct(row);

export const adminDeleteProduct = async (id: string): Promise<void> => (await repo()).catalog.deleteProduct(id);

export const adminListProductCategoryIds = async (productId: string): Promise<string[]> =>
  (await repo()).catalog.listProductCategoryIds(productId);

export const adminSetProductCategories = async (
  productId: string,
  toAdd: string[],
  toRemove: string[],
): Promise<void> => (await repo()).catalog.setProductCategories(productId, toAdd, toRemove);

// ── Categories ─────────────────────────────────────────────────────────────

export const adminListCategories = async (): Promise<Category[]> => (await repo()).catalog.listCategories();

export const adminInsertCategory = async (row: CategoryInsert): Promise<void> =>
  (await repo()).catalog.insertCategory(row);

export const adminUpdateCategory = async (id: string, patch: CategoryUpdate): Promise<void> =>
  (await repo()).catalog.updateCategory(id, patch);

export const adminDeleteCategory = async (id: string): Promise<void> =>
  (await repo()).catalog.deleteCategory(id);

// ── Orders / dispatch / analytics / customers ──────────────────────────────

export const adminListOrders = async (): Promise<Order[]> => (await repo()).orders.listOrders();

export const adminListOrderItems = async (orderId: string): Promise<OrderItem[]> =>
  (await repo()).orders.listOrderItems(orderId);

export const adminListAllOrderItems = async (): Promise<OrderItem[]> => (await repo()).orders.listAllOrderItems();

export const adminListOrderEvents = async (orderId: string): Promise<OrderEvent[]> =>
  (await repo()).orders.listOrderEvents(orderId);

export const adminGetOrder = async (id: string): Promise<Order | null> => (await repo()).orders.getOrder(id);

export const adminUpdateOrder = async (id: string, patch: Partial<Order>): Promise<void> =>
  (await repo()).orders.updateOrder(id, patch as never);

// ── Reviews moderation ─────────────────────────────────────────────────────

export const adminListReviews = async (): Promise<AdminReview[]> => (await repo()).reviews.listAdminReviews();

export const adminUpdateReview = async (
  id: string,
  patch: Partial<Omit<AdminReview, "products" | "id" | "product_id" | "created_at">>,
): Promise<void> => (await repo()).reviews.updateReview(id, patch);

export const adminDeleteReview = async (id: string): Promise<void> => (await repo()).reviews.deleteReview(id);

// ── Coupons ────────────────────────────────────────────────────────────────

export const adminListCoupons = async (): Promise<Coupon[]> => (await repo()).coupons.listCoupons();

export const adminUpsertCoupon = async (draft: CouponDraft): Promise<void> =>
  (await repo()).coupons.upsertCoupon(draft);

export const adminDeleteCoupon = async (id: string): Promise<void> => (await repo()).coupons.deleteCoupon(id);

// ── Settings ───────────────────────────────────────────────────────────────

export const adminSettings = async (): Promise<SettingsRow | null> => (await repo()).settings.adminSettings();

export const adminUpdateSettings = async (patch: Partial<SettingsRow>): Promise<void> =>
  (await repo()).settings.updateSettings(patch);

// ── Team ────────────────────────────────────────────────────────────────────

export const adminListTeam = async (): Promise<TeamMember[]> => (await repo()).users.listTeam();

export const adminCreateTeamUser = async (
  email: string,
  password: string,
  fullName: string,
  role: AppRole,
): Promise<{ id: string; email: string | null }> =>
  (await repo()).users.createTeamUser(email, password, fullName, role);

export const adminSetUserRole = async (userId: string, role: AppRole): Promise<void> =>
  (await repo()).users.setUserRole(userId, role);

// ── Media library (storage) ────────────────────────────────────────────────

export const adminListStorage = async (limit = 2000): Promise<StorageListEntry[]> =>
  (await repo()).media.listStorage(limit);

export const adminCreateSignedUrls = async (
  paths: string[],
  expiresInSeconds: number,
): Promise<Map<string, string>> => (await repo()).media.createSignedUrls(paths, expiresInSeconds);

export const adminCreateSignedUrl = async (
  path: string,
  expiresInSeconds: number,
): Promise<string | null> => (await repo()).media.createSignedUrl(path, expiresInSeconds);

export const adminRemoveStorage = async (paths: string[]): Promise<void> =>
  (await repo()).media.removeStorage(paths);

export const adminListMediaUsage = async (): Promise<{
  productImages: string[];
  categoryImages: string[];
}> => (await repo()).catalog.listMediaUsage();
