import { NextResponse } from "next/server";
import { z } from "zod";
import { rateLimit, clientIp } from "@/lib/rate-limit";

const schema = z.object({
  orderNumber: z.number().int().positive(),
  phone: z.string().min(7).max(20),
});

export async function POST(req: Request) {
  try {
    // Guest endpoint that triggers outbound email — throttle per IP.
    if (!rateLimit(`order-email:${clientIp(req)}`, 10, 60_000)) {
      return NextResponse.json({ sent: false, error: "Too many requests" }, { status: 429 });
    }

    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ sent: false, error: "Invalid payload" }, { status: 400 });
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: order } = await supabaseAdmin
      .from("orders")
      .select(
        "id, order_number, customer_name, customer_email, phone, address, area, subtotal, delivery_charge, total, created_at"
      )
      .eq("order_number", parsed.data.orderNumber)
      .maybeSingle();

    const digits = (s: string) => s.replace(/\D/g, "").slice(-11);
    if (!order || !order.customer_email || digits(order.phone) !== digits(parsed.data.phone)) {
      return NextResponse.json({ sent: false });
    }

    if (Date.now() - new Date(order.created_at).getTime() > 30 * 60 * 1000) {
      return NextResponse.json({ sent: false });
    }

    const { data: items } = await supabaseAdmin
      .from("order_items")
      .select("product_name, size, quantity, unit_price")
      .eq("order_id", order.id);

    const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
    const r = await sendTemplateEmail("order-placed", order.customer_email, {
      idempotencyKey: `order-placed-${order.id}`,
      templateData: {
        name: order.customer_name,
        orderNumber: order.order_number,
        items: (items ?? []).map((i) => ({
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
      // Clean 503 — mirrors the SMS route's "key absent" behavior.
      return NextResponse.json({ sent: false, error: "email_not_configured" }, { status: 503 });
    }
    console.error("Order email error:", error);
    return NextResponse.json({ sent: false }, { status: 500 });
  }
}
