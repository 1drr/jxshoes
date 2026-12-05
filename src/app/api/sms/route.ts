import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { DEFAULT_BRAND_NAME } from "@/lib/brand-defaults";

const schema = z.object({
  orderId: z.string().uuid(),
  userId: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ sent: false, reason: "Invalid payload" }, { status: 400 });
    }

    const authHeader = req.headers.get("authorization");
    if (!authHeader || !authHeader.toLowerCase().startsWith("bearer ")) {
      return NextResponse.json({ sent: false, reason: "Unauthorized: Missing Bearer Token" }, { status: 401 });
    }

    const token = authHeader.replace(/^Bearer\s+/i, "");
    const { data: userData, error: authError } = await supabaseAdmin.auth.getUser(token);

    if (authError || !userData?.user) {
      return NextResponse.json({ sent: false, reason: "Unauthorized: Invalid Session Token" }, { status: 401 });
    }

    const { data: isAdmin } = await supabaseAdmin.rpc("has_role", {
      _user_id: userData.user.id,
      _role: "admin",
    });
    let isModerator = false;
    if (!isAdmin) {
      const { data: modCheck } = await supabaseAdmin.rpc("has_role", {
        _user_id: userData.user.id,
        _role: "moderator",
      });
      isModerator = !!modCheck;
    }

    if (!isAdmin && !isModerator) {
      return NextResponse.json({ sent: false, reason: "Forbidden: Administrative Authorization Required" }, { status: 403 });
    }

    const apiKey = process.env["SMS_API_KEY"];
    const senderId = process.env["SMS_SENDER_ID"] ?? "";
    if (!apiKey) return NextResponse.json({ sent: false, reason: "SMS not set up yet" });

    const { data: order } = await supabaseAdmin
      .from("orders")
      .select("id, order_number, customer_name, phone, total, delivery_charge, confirmation_sms_sent_at")
      .eq("id", parsed.data.orderId)
      .single();

    if (!order) return NextResponse.json({ sent: false, reason: "Order not found" });
    if (order.confirmation_sms_sent_at) return NextResponse.json({ sent: false, reason: "Already sent" });

    let number = order.phone.replace(/\D/g, "");
    if (number.startsWith("01")) number = `88${number}`;
    const due = Number(order.total) - Number(order.delivery_charge);
    const message = `Dear ${order.customer_name}, your ${DEFAULT_BRAND_NAME} order #${order.order_number} is confirmed. Pay BDT ${due} on delivery. Thank you!`;
    const url = process.env["SMS_API_URL"] ?? "http://bulksmsbd.net/api/smsapi";
    const res = await fetch(
      `${url}?${new URLSearchParams({ api_key: apiKey, type: "text", number, senderid: senderId, message })}`
    );
    const textBody = await res.text();
    if (!res.ok) {
      console.error("SMS failed", res.status, textBody);
      return NextResponse.json({ sent: false, reason: `SMS provider error ${res.status}` });
    }

    await supabaseAdmin
      .from("orders")
      .update({ confirmation_sms_sent_at: new Date().toISOString() })
      .eq("id", order.id);

    return NextResponse.json({ sent: true, reason: null });
  } catch (error) {
    console.error("SMS error:", error);
    return NextResponse.json({ sent: false, reason: "Internal error" }, { status: 500 });
  }
}
