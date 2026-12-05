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

const repo = () => getRepositories();

// ── Products ───────────────────────────────────────────────────────────────

export const adminListProducts = (): Promise<Product[]> => repo().catalog.listAllProducts();

export const adminListProductIdCategories = (): Promise<
  Array<Pick<Product, "id" | "category_id">>
> => repo().catalog.listProductIdCategories();

export const adminUpdateProduct = (id: string, patch: ProductUpdate): Promise<void> =>
  repo().catalog.updateProduct(id, patch);

export const adminInsertProduct = (row: ProductInsert): Promise<{ id: string }> =>
  repo().catalog.insertProduct(row);

export const adminDeleteProduct = (id: string): Promise<void> => repo().catalog.deleteProduct(id);

export const adminListProductCategoryIds = (productId: string): Promise<string[]> =>
  repo().catalog.listProductCategoryIds(productId);

export const adminSetProductCategories = (
  productId: string,
  toAdd: string[],
  toRemove: string[],
): Promise<void> => repo().catalog.setProductCategories(productId, toAdd, toRemove);

// ── Categories ─────────────────────────────────────────────────────────────

export const adminListCategories = (): Promise<Category[]> => repo().catalog.listCategories();

export const adminInsertCategory = (row: CategoryInsert): Promise<void> =>
  repo().catalog.insertCategory(row);

export const adminUpdateCategory = (id: string, patch: CategoryUpdate): Promise<void> =>
  repo().catalog.updateCategory(id, patch);

export const adminDeleteCategory = (id: string): Promise<void> =>
  repo().catalog.deleteCategory(id);

// ── Orders / dispatch / analytics / customers ──────────────────────────────

export const adminListOrders = (): Promise<Order[]> => repo().orders.listOrders();

export const adminListOrderItems = (orderId: string): Promise<OrderItem[]> =>
  repo().orders.listOrderItems(orderId);

export const adminListAllOrderItems = (): Promise<OrderItem[]> => repo().orders.listAllOrderItems();

export const adminListOrderEvents = (orderId: string): Promise<OrderEvent[]> =>
  repo().orders.listOrderEvents(orderId);

export const adminGetOrder = (id: string): Promise<Order | null> => repo().orders.getOrder(id);

export const adminUpdateOrder = (id: string, patch: Partial<Order>): Promise<void> =>
  repo().orders.updateOrder(id, patch as never);

// ── Reviews moderation ─────────────────────────────────────────────────────

export const adminListReviews = (): Promise<AdminReview[]> => repo().reviews.listAdminReviews();

export const adminUpdateReview = (
  id: string,
  patch: Partial<Omit<AdminReview, "products" | "id" | "product_id" | "created_at">>,
): Promise<void> => repo().reviews.updateReview(id, patch);

export const adminDeleteReview = (id: string): Promise<void> => repo().reviews.deleteReview(id);

// ── Coupons ────────────────────────────────────────────────────────────────

export const adminListCoupons = (): Promise<Coupon[]> => repo().coupons.listCoupons();

export const adminUpsertCoupon = (draft: CouponDraft): Promise<void> =>
  repo().coupons.upsertCoupon(draft);

export const adminDeleteCoupon = (id: string): Promise<void> => repo().coupons.deleteCoupon(id);

// ── Settings ───────────────────────────────────────────────────────────────

export const adminSettings = (): Promise<SettingsRow | null> => repo().settings.adminSettings();

export const adminUpdateSettings = (patch: Partial<SettingsRow>): Promise<void> =>
  repo().settings.updateSettings(patch);

// ── Team ────────────────────────────────────────────────────────────────────

export const adminListTeam = (): Promise<TeamMember[]> => repo().users.listTeam();

export const adminCreateTeamUser = (
  email: string,
  password: string,
  fullName: string,
  role: AppRole,
): Promise<{ id: string; email: string | null }> =>
  repo().users.createTeamUser(email, password, fullName, role);

export const adminSetUserRole = (userId: string, role: AppRole): Promise<void> =>
  repo().users.setUserRole(userId, role);

// ── Media library (storage) ────────────────────────────────────────────────

export const adminListStorage = (limit = 2000): Promise<StorageListEntry[]> =>
  repo().media.listStorage(limit);

export const adminCreateSignedUrls = (
  paths: string[],
  expiresInSeconds: number,
): Promise<Map<string, string>> => repo().media.createSignedUrls(paths, expiresInSeconds);

export const adminCreateSignedUrl = (
  path: string,
  expiresInSeconds: number,
): Promise<string | null> => repo().media.createSignedUrl(path, expiresInSeconds);

export const adminRemoveStorage = (paths: string[]): Promise<void> =>
  repo().media.removeStorage(paths);

export const adminListMediaUsage = (): Promise<{
  productImages: string[];
  categoryImages: string[];
}> => repo().catalog.listMediaUsage();
