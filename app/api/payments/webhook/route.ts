import { NextResponse } from "next/server";
import { z } from "zod";

import { createServiceClient } from "@/lib/supabase/admin";
import { fetchTossPayment } from "@/lib/toss";

const webhookSchema = z.object({
  eventType: z.string(),
  data: z
    .object({
      paymentKey: z.string().optional(),
      orderId: z.string().optional(),
      status: z.string().optional(),
    })
    .passthrough(),
});

/**
 * Toss webhook — idempotent paid transition + stock decrement.
 * Configure webhook URL: https://<domain>/api/payments/webhook
 */
export async function POST(request: Request) {
  try {
    const json: unknown = await request.json();
    const parsed = webhookSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const paymentKey = parsed.data.data.paymentKey;
    const orderId = parsed.data.data.orderId;
    if (!paymentKey || !orderId) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const payment = await fetchTossPayment(paymentKey);
    if (payment.status !== "DONE") {
      return NextResponse.json({ ok: true, status: payment.status });
    }

    const admin = createServiceClient();
    const { data: order } = await admin
      .from("orders")
      .select("id, status, amount")
      .eq("toss_order_id", orderId)
      .maybeSingle();

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (order.status === "paid") {
      return NextResponse.json({ ok: true, alreadyPaid: true });
    }

    if (order.amount !== payment.totalAmount) {
      return NextResponse.json({ error: "Amount mismatch" }, { status: 400 });
    }

    const { data: items } = await admin
      .from("order_items")
      .select("product_id, quantity")
      .eq("order_id", order.id);

    for (const item of items ?? []) {
      await admin.rpc("decrement_product_stock", {
        p_product_id: item.product_id,
        p_qty: item.quantity,
      });
    }

    await admin
      .from("orders")
      .update({
        status: "paid",
        toss_payment_key: paymentKey,
        paid_at: payment.approvedAt ?? new Date().toISOString(),
      })
      .eq("id", order.id)
      .eq("status", "pending");

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Webhook failed" },
      { status: 500 },
    );
  }
}
