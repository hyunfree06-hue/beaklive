import { NextResponse } from "next/server";

import { getSessionUser } from "@/lib/auth/session";
import { createServiceClient } from "@/lib/supabase/admin";
import { confirmTossPayment, tossConfirmSchema } from "@/lib/toss";

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    const json: unknown = await request.json();
    const parsed = tossConfirmSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid body", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const admin = createServiceClient();
    const { data: order, error } = await admin
      .from("orders")
      .select("id, user_id, amount, status, toss_order_id")
      .eq("toss_order_id", parsed.data.orderId)
      .maybeSingle();

    if (error || !order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (order.user_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (order.status === "paid") {
      return NextResponse.json({ ok: true, alreadyPaid: true, orderId: order.id });
    }

    if (order.amount !== parsed.data.amount) {
      return NextResponse.json({ error: "Amount mismatch" }, { status: 400 });
    }

    const payment = await confirmTossPayment(parsed.data);

    const { data: items } = await admin
      .from("order_items")
      .select("product_id, quantity")
      .eq("order_id", order.id);

    for (const item of items ?? []) {
      const { error: stockError } = await admin.rpc("decrement_product_stock", {
        p_product_id: item.product_id,
        p_qty: item.quantity,
      });
      if (stockError) {
        await admin
          .from("orders")
          .update({ status: "failed" })
          .eq("id", order.id);
        return NextResponse.json(
          { error: `Stock error: ${stockError.message}` },
          { status: 409 },
        );
      }
    }

    const { error: updateError } = await admin
      .from("orders")
      .update({
        status: "paid",
        toss_payment_key: payment.paymentKey,
        paid_at: payment.approvedAt ?? new Date().toISOString(),
      })
      .eq("id", order.id)
      .eq("status", "pending");

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, orderId: order.id, payment });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Confirm failed" },
      { status: 500 },
    );
  }
}
