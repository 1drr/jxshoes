import { NextResponse } from "next/server";
import { z } from "zod";
import { DEFAULT_BRAND_NAME } from "@/lib/brand-defaults";
import { requireOrderAccess } from "@/server/auth/guard";
import { getServerD1 } from "@/server/d1/client";
import { d1OrdersRepository } from "@/server/repositories/d1/orders";
import { getCloudflareContext } from "@opennextjs/cloudflare";

const schema = z.object({
  orderId: z.string().uuid(),
  userId: z.string().optional(),
});

/**
 * POST /api/sms — confirmation SMS trigger (G2-7, AGENTS.md rule 10).
 *
 * Guards: admin OR moderator (cookie session); order must exist and not
 * have been sent one already (confirmation_sms_sent_at is set at ENQUEUE —
 * at-most-once per order). Delivery is queued to SMS_QUEUE; the ops Worker
 * consumer sends via the Bangladesh gateway when SMS_API_KEY is set there
 * (owner key — nothing is sent to real people until the owner configures
 * it; the consumer logs honestly otherwise).
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ sent: false, reason: "Invalid payload" }, { status: 400 });
    }

    // D1 path: cookie session + role matrix (admin or moderator).
    const db = getServerD1();
    if (db) {
      const ctx = await requireOrderAccess(req);
      if (!ctx.ok || !ctx.session) {
        return NextResponse.json({ sent: false, reason: ctx.error }, { status: ctx.status });
      }

      const order = await d1OrdersRepository(db).getOrder(parsed.data.orderId);
      if (!order) return NextResponse.json({ sent: false, reason: "Order not found" });
      if (order.confirmation_sms_sent_at) {
        return NextResponse.json({ sent: false, reason: "Already sent" });
      }

      let number = order.phone.replace(/\D/g, "");
      if (number.startsWith("01")) number = `88${number}`;
      const due = Number(order.total) - Number(order.delivery_charge);
      const message = `Dear ${order.customer_name}, your ${DEFAULT_BRAND_NAME} order #${order.order_number} is confirmed. Pay BDT ${due} on delivery. Thank you!`;

      const { env } = getCloudflareContext() as unknown as {
        env?: { SMS_QUEUE?: { send: (body: unknown) => Promise<void> } };
      };
      if (!env?.SMS_QUEUE) {
        return NextResponse.json({ sent: false, reason: "SMS queue is not configured" }, { status: 503 });
      }
      await env.SMS_QUEUE.send({ kind: "sms", orderId: order.id, number, message });

      // At-most-once: stamp the idempotency column at enqueue time.
      await d1OrdersRepository(db).updateOrder(
        order.id,
        { confirmation_sms_sent_at: new Date().toISOString() } as never,
        { email: ctx.session.email },
      );
      return NextResponse.json({ sent: true, reason: null, queued: true });
    }

    // Legacy (Supabase) path kept until G2-9 removes the baseline.
    const { bearerToken, getUserFromToken, hasRole } = await import("@/lib/auth");
    const { getRepositories } = await import("@/server/repositories");
    const token = bearerToken(req);
    if (!token) {
      return NextResponse.json({ sent: false, reason: "Unauthorized: Missing Bearer Token" }, { status: 401 });
    }
    const user = await getUserFromToken(token);
    if (!user) {
      return NextResponse.json({ sent: false, reason: "Unauthorized: Invalid Session Token" }, { status: 401 });
    }
    const isAdmin = await hasRole(user.userId, "admin");
    let isModerator = false;
    if (!isAdmin) isModerator = await hasRole(user.userId, "moderator");
    if (!isAdmin && !isModerator) {
      return NextResponse.json({ sent: false, reason: "Forbidden: Administrative Authorization Required" }, { status: 403 });
    }
    const order = await (await getRepositories()).orders.getOrder(parsed.data.orderId);
    if (!order) return NextResponse.json({ sent: false, reason: "Order not found" });
    if (order.confirmation_sms_sent_at) return NextResponse.json({ sent: false, reason: "Already sent" });
    return NextResponse.json({ sent: false, reason: "SMS not set up yet" }, { status: 503 });
  } catch (error) {
    console.error("SMS error:", error);
    return NextResponse.json({ sent: false, reason: "Internal error" }, { status: 500 });
  }
}
