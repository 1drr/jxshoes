import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "@/server/rate-limit";
import { getServerD1 } from "@/server/d1/client";
import { hasApiHeader } from "@/server/auth/guard";

const schema = z.object({
  orderNumber: z.number().int().positive(),
  phone: z.string().min(7).max(20),
});

/**
 * POST /api/order-email — order-confirmation email trigger (G2-7).
 *
 * Guards (engine contract, AGENTS.md rule 2): distributed rate limit
 * 10/min/IP; order number + phone-digit re-verification (last 11 digits);
 * 30-minute window from placement; idempotent per order (KV marker on the
 * enqueue side + the queue consumer's provider logic). Delivery itself is
 * queued to EMAIL_QUEUE — the ops Worker consumer chooses the provider;
 * nothing reaches a real mailbox unless a provider is configured (owner
 * decision, OWNER_INPUTS.md).
 */
export async function POST(req: Request) {
  try {
    if (!hasApiHeader(req)) {
      return NextResponse.json({ sent: false, error: "Missing API header." }, { status: 403 });
    }
    const db = getServerD1();
    if (!db) {
      return NextResponse.json({ sent: false, error: "backend_unavailable" }, { status: 503 });
    }
    const limit = await checkRateLimit(db, "order-email", req, 10, 60);
    if (!limit.ok) {
      return NextResponse.json(
        { sent: false, error: "Too many requests" },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
      );
    }

    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ sent: false, error: "Invalid payload" }, { status: 400 });
    }

    const { getRepositories } = await import("@/server/repositories");
    const order = await (await getRepositories()).orders.getOrderForEmail(
      parsed.data.orderNumber,
      parsed.data.phone,
    );
    if (!order) {
      return NextResponse.json({ sent: false });
    }

    if (Date.now() - new Date(order.created_at).getTime() > 30 * 60 * 1000) {
      return NextResponse.json({ sent: false });
    }

    const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
    const r = await sendTemplateEmail("order-placed", order.customer_email, {
      idempotencyKey: `order-placed-${order.id}`,
      templateData: {
        name: order.customer_name,
        orderNumber: order.order_number,
        items: order.items.map((i) => ({
          name: i.product_name,
          size: i.size,
          quantity: i.quantity,
          price: Number(i.unit_price),
        })),
        subtotal: Number(order.subtotal),
        delivery: Number(order.delivery_charge),
        total: Number(order.total),
        address: `${order.address}, ${order.area}`,
      },
    });

    return NextResponse.json({ sent: r.sent });
  } catch (error) {
    if (error instanceof Error && error.name === "MailNotConfiguredError") {
      // Clean 503 — no queue binding means no email path (local dev).
      return NextResponse.json({ sent: false, error: "email_not_configured" }, { status: 503 });
    }
    console.error("Order email error:", error);
    return NextResponse.json({ sent: false }, { status: 500 });
  }
}
