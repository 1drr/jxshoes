/**
 * Orders facade — the money-path surface for storefront UI.
 * All calls delegate to the repository layer (server-authoritative RPCs
 * today; D1 batch routes in G2). Never trust client-computed totals.
 */
import { getRepositories } from "@/server/repositories";
import type { CouponCheckResult, PlaceOrderInput } from "@/server/repositories/types";

export type { CouponCheckResult };

export async function checkCoupon(code: string, subtotal: number): Promise<CouponCheckResult> {
  return (await getRepositories()).orders.checkCoupon(code, subtotal);
}

export async function placeOrder(input: PlaceOrderInput): Promise<number> {
  return (await getRepositories()).orders.placeOrder(input);
}

export async function trackOrder(orderNumber: number, phone: string) {
  return (await getRepositories()).orders.trackOrder(orderNumber, phone);
}

export async function deliveryPaymentInfo(orderNumber: number, phone: string) {
  return (await getRepositories()).orders.deliveryPaymentInfo(orderNumber, phone);
}

export async function submitDeliveryPayment(orderNumber: number, phone: string, sender: string) {
  return (await getRepositories()).orders.submitDeliveryPayment(orderNumber, phone, sender);
}
