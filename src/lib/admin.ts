import { supabase } from "@/integrations/supabase/client";

export const ORDER_STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const statusClass: Record<string, string> = {
  pending: "bg-chart-4/20 text-foreground",
  confirmed: "bg-chart-2/20 text-foreground",
  shipped: "bg-chart-3/30 text-foreground",
  delivered: "bg-primary text-primary-foreground",
  cancelled: "bg-destructive/15 text-destructive",
};

const EVENT_LABELS: Record<string, string> = {
  placed: "Order placed",
  "status:pending": "Set back to pending",
  "status:confirmed": "Payment confirmed & order confirmed",
  "status:shipped": "Dispatched",
  "status:delivered": "Marked delivered",
  "status:cancelled": "Cancelled",
  "payment:submitted": "Customer submitted bKash sender number",
  "payment:verified": "Payment marked paid",
  "payment:unpaid": "Payment marked not paid",
};

/** Human-readable label for a recorded order activity entry. */
export function eventLabel(action: string) {
  return EVENT_LABELS[action] ?? action;
}

/**
 * Uploads an image to the Cloudinary CDN and returns its permanent URL.
 * All admin uploads (products, categories, media manager, photo editor) go
 * through here so every image is stored in Cloudinary, organized per folder:
 *   jxshoes/products | jxshoes/categories | jxshoes/media
 */
export async function uploadProductImage(
  file: File,
  folder: "products" | "categories" | "media" = "media"
) {
  const { data: session } = await supabase.auth.getSession();
  const token = session.session?.access_token;
  if (!token) throw new Error("Sign in required to upload media.");

  const fd = new FormData();
  fd.append("file", file);
  fd.append("folder", folder);
  const res = await fetch("/api/admin/media", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: fd,
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.error || `Cloudinary upload failed (${res.status})`);
  return json.asset.previewUrl as string;
}
