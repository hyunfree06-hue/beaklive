"use server";

import { z } from "zod";

import { getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/admin";

const prepareSchema = z.object({
  broadcastId: z.string().uuid().optional(),
  productId: z.string().uuid(),
  quantity: z.number().int().min(1).max(99),
});

export async function prepareOrderAction(input: z.infer<typeof prepareSchema>) {
  const profile = await getCurrentProfile();
  if (!profile) {
    return { ok: false as const, message: "로그인이 필요합니다" };
  }

  const parsed = prepareSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, message: "Invalid input" };
  }

  const supabase = createClient();
  const { data: product, error } = await supabase
    .from("products")
    .select("id, name, price, stock, is_active")
    .eq("id", parsed.data.productId)
    .maybeSingle();

  if (error || !product || !product.is_active) {
    return { ok: false as const, message: "상품을 찾을 수 없습니다" };
  }

  if (product.stock < parsed.data.quantity) {
    return { ok: false as const, message: "재고가 부족합니다" };
  }

  const amount = product.price * parsed.data.quantity;
  const tossOrderId = `somgo_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .insert({
      user_id: profile.id,
      broadcast_id: parsed.data.broadcastId ?? null,
      status: "pending",
      amount,
      toss_order_id: tossOrderId,
    })
    .select("id, toss_order_id, amount")
    .single();

  if (orderError || !order) {
    return { ok: false as const, message: orderError?.message ?? "주문 생성 실패" };
  }

  const { error: itemError } = await supabase.from("order_items").insert({
    order_id: order.id,
    product_id: product.id,
    quantity: parsed.data.quantity,
    unit_price: product.price,
  });

  if (itemError) {
    const admin = createServiceClient();
    await admin.from("orders").delete().eq("id", order.id);
    return { ok: false as const, message: itemError.message };
  }

  return {
    ok: true as const,
    orderId: order.id,
    tossOrderId: order.toss_order_id,
    amount: order.amount,
    orderName: `${product.name} x${parsed.data.quantity}`,
    customerName: profile.nickname,
  };
}
