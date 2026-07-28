"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireHostProfile, getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

const productSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().max(2000).default(""),
  price: z.number().int().min(0),
  stock: z.number().int().min(0),
  thumbnailUrl: z.string().url().nullable().optional(),
});

export async function createProductAction(
  input: z.infer<typeof productSchema>,
) {
  const host = await requireHostProfile();
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, message: "상품 정보를 확인하세요" };
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from("products")
    .insert({
      host_id: host.id,
      name: parsed.data.name,
      description: parsed.data.description,
      price: parsed.data.price,
      stock: parsed.data.stock,
      thumbnail_url: parsed.data.thumbnailUrl ?? null,
    })
    .select("*")
    .single();

  if (error || !data) {
    return { ok: false as const, message: error?.message ?? "생성 실패" };
  }

  revalidatePath("/studio");
  return { ok: true as const, product: data };
}

const linkSchema = z.object({
  broadcastId: z.string().uuid(),
  productId: z.string().uuid(),
  setActiveBanner: z.boolean().default(false),
});

export async function linkProductToBroadcastAction(
  input: z.infer<typeof linkSchema>,
) {
  const host = await requireHostProfile();
  const parsed = linkSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, message: "Invalid input" };
  }

  const supabase = createClient();
  const { data: broadcast } = await supabase
    .from("broadcasts")
    .select("id")
    .eq("id", parsed.data.broadcastId)
    .eq("host_id", host.id)
    .maybeSingle();

  if (!broadcast) {
    return { ok: false as const, message: "Forbidden" };
  }

  if (parsed.data.setActiveBanner) {
    await supabase
      .from("broadcast_products")
      .update({ is_active_banner: false })
      .eq("broadcast_id", parsed.data.broadcastId)
      .eq("is_active_banner", true);
  }

  const { error } = await supabase.from("broadcast_products").upsert({
    broadcast_id: parsed.data.broadcastId,
    product_id: parsed.data.productId,
    is_active_banner: parsed.data.setActiveBanner,
    sort_order: 0,
  });

  if (error) {
    return { ok: false as const, message: error.message };
  }

  revalidatePath("/studio");
  revalidatePath(`/live/${parsed.data.broadcastId}`);
  return { ok: true as const };
}

export async function setActiveBannerAction(input: {
  broadcastId: string;
  productId: string | null;
}) {
  const host = await requireHostProfile();
  const parsed = z
    .object({
      broadcastId: z.string().uuid(),
      productId: z.string().uuid().nullable(),
    })
    .safeParse(input);

  if (!parsed.success) {
    return { ok: false as const, message: "Invalid input" };
  }

  const supabase = createClient();
  const { data: broadcast } = await supabase
    .from("broadcasts")
    .select("id")
    .eq("id", parsed.data.broadcastId)
    .eq("host_id", host.id)
    .maybeSingle();

  if (!broadcast) {
    return { ok: false as const, message: "Forbidden" };
  }

  await supabase
    .from("broadcast_products")
    .update({ is_active_banner: false })
    .eq("broadcast_id", parsed.data.broadcastId)
    .eq("is_active_banner", true);

  if (parsed.data.productId) {
    const { error } = await supabase.from("broadcast_products").upsert({
      broadcast_id: parsed.data.broadcastId,
      product_id: parsed.data.productId,
      is_active_banner: true,
      sort_order: 0,
    });
    if (error) {
      return { ok: false as const, message: error.message };
    }
  }

  revalidatePath(`/live/${parsed.data.broadcastId}`);
  return { ok: true as const };
}

const cartSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(1).max(99).default(1),
  broadcastId: z.string().uuid().optional(),
});

export async function addToCartAction(input: z.infer<typeof cartSchema>) {
  const profile = await getCurrentProfile();
  if (!profile) {
    return { ok: false as const, message: "로그인이 필요합니다" };
  }

  const parsed = cartSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, message: "Invalid input" };
  }

  const supabase = createClient();
  const { data: cart } = await supabase
    .from("carts")
    .select("id")
    .eq("user_id", profile.id)
    .maybeSingle();

  if (!cart) {
    return { ok: false as const, message: "장바구니를 찾을 수 없습니다" };
  }

  const { data: existing } = await supabase
    .from("cart_items")
    .select("id, quantity")
    .eq("cart_id", cart.id)
    .eq("product_id", parsed.data.productId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("cart_items")
      .update({
        quantity: existing.quantity + parsed.data.quantity,
        broadcast_id: parsed.data.broadcastId ?? null,
      })
      .eq("id", existing.id);
    if (error) return { ok: false as const, message: error.message };
  } else {
    const { error } = await supabase.from("cart_items").insert({
      cart_id: cart.id,
      product_id: parsed.data.productId,
      quantity: parsed.data.quantity,
      broadcast_id: parsed.data.broadcastId ?? null,
    });
    if (error) return { ok: false as const, message: error.message };
  }

  return { ok: true as const };
}
