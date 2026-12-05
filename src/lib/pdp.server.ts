// JxShoes — server-side reads for PDP metadata & JSON-LD.
// All access goes through the repository layer; nothing here touches a
// Supabase client directly (G2 swaps the provider transparently).

import { getRepositories } from "@/server/repositories";
import type { Product } from "@/server/repositories/types";

export type PdpProduct = Product;

export async function fetchProductForMeta(slug: string): Promise<PdpProduct | null> {
  try {
    return (await getRepositories()).catalog.getProductBySlug(slug);
  } catch {
    return null;
  }
}

export async function fetchReviewAggregate(
  productId: string,
): Promise<{ count: number; avg: number | null }> {
  try {
    return (await getRepositories()).reviews.productReviewStats(productId);
  } catch {
    return { count: 0, avg: null };
  }
}

export async function fetchCategoryForMeta(
  categoryId: string | null,
): Promise<{ name: string; slug: string } | null> {
  if (!categoryId) return null;
  try {
    return (await getRepositories()).catalog.getCategoryById(categoryId);
  } catch {
    return null;
  }
}
