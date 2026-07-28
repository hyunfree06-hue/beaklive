"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

import {
  LiveEvents,
  type BannerUpdatePayload,
} from "@/lib/realtime";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export type BannerProduct = {
  id: string;
  name: string;
  price: number;
  stock: number;
  thumbnailUrl: string | null;
};

type ProductBannerProps = {
  broadcastId: string;
  ready: boolean;
  onBroadcast: <T extends object>(
    event: string,
    handler: (payload: T) => void,
  ) => () => void;
  initialProduct?: BannerProduct | null;
  onOpenProduct: (product: BannerProduct) => void;
  className?: string;
};

export function ProductBanner({
  broadcastId,
  ready,
  onBroadcast,
  initialProduct = null,
  onOpenProduct,
  className,
}: ProductBannerProps) {
  const [product, setProduct] = useState<BannerProduct | null>(initialProduct);

  useEffect(() => {
    if (!ready) return;
    return onBroadcast<BannerUpdatePayload>(
      LiveEvents.BannerUpdate,
      (payload) => {
        if (payload.broadcastId !== broadcastId) return;
        if (!payload.productId || !payload.product) {
          setProduct(null);
          return;
        }
        setProduct({
          id: payload.product.id,
          name: payload.product.name,
          price: payload.product.price,
          stock: payload.product.stock,
          thumbnailUrl: payload.product.thumbnailUrl,
        });
      },
    );
  }, [ready, onBroadcast, broadcastId]);

  if (!product) return null;

  return (
    <div
      className={cn(
        "absolute inset-x-3 bottom-44 z-20 overflow-hidden rounded-xl border border-white/15 bg-black/65 shadow-lg backdrop-blur",
        className,
      )}
    >
      <button
        type="button"
        className="flex w-full items-center gap-3 p-3 text-left text-white"
        onClick={() => onOpenProduct(product)}
      >
        <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-white/10">
          {product.thumbnailUrl ? (
            <Image
              src={product.thumbnailUrl}
              alt=""
              fill
              className="object-cover"
              sizes="56px"
              unoptimized
            />
          ) : (
            <div className="flex h-full items-center justify-center text-[10px] text-white/50">
              IMG
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{product.name}</p>
          <p className="text-sm text-rose-300">
            {product.price.toLocaleString("ko-KR")}원
          </p>
          <p className="text-[11px] text-white/60">재고 {product.stock}</p>
        </div>
        <Button size="sm" className="shrink-0 rounded-full" asChild>
          <span>구매</span>
        </Button>
      </button>
    </div>
  );
}
