"use client";

import { useState, useTransition } from "react";

import {
  createProductAction,
  linkProductToBroadcastAction,
  setActiveBannerAction,
} from "@/lib/products/actions";
import {
  createRealtimeClient,
  liveRoomChannelName,
  LiveEvents,
  type BannerUpdatePayload,
} from "@/lib/realtime";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type ProductRow = {
  id: string;
  name: string;
  price: number;
  stock: number;
  thumbnail_url: string | null;
};

export function StudioProductsPanel({
  broadcastId,
  products,
}: {
  broadcastId: string;
  products: ProductRow[];
}) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState(10000);
  const [stock, setStock] = useState(50);
  const [list, setList] = useState(products);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function createProduct(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const result = await createProductAction({
        name,
        description: "",
        price,
        stock,
      });
      if (!result.ok) {
        setMessage(result.message);
        return;
      }
      setList((prev) => [result.product, ...prev]);
      await linkProductToBroadcastAction({
        broadcastId,
        productId: result.product.id,
        setActiveBanner: false,
      });
      setName("");
      setMessage("상품이 추가되었습니다");
    });
  }

  function activate(product: ProductRow) {
    startTransition(async () => {
      const result = await setActiveBannerAction({
        broadcastId,
        productId: product.id,
      });
      if (!result.ok) {
        setMessage(result.message);
        return;
      }

      try {
        const client = createRealtimeClient();
        if (!client) return;
        const channel = client.channel(liveRoomChannelName(broadcastId));
        await channel.subscribe();
        const payload: BannerUpdatePayload = {
          broadcastId,
          productId: product.id,
          product: {
            id: product.id,
            name: product.name,
            price: product.price,
            stock: product.stock,
            thumbnailUrl: product.thumbnail_url,
          },
        };
        await channel.broadcast(LiveEvents.BannerUpdate, payload);
        await client.removeChannel(channel);
      } catch {
        /* optional */
      }
      setMessage(`배너: ${product.name}`);
    });
  }

  return (
    <div className="space-y-3 rounded-xl border p-4">
      <h3 className="text-sm font-semibold">상품 / 배너</h3>
      <form onSubmit={createProduct} className="grid gap-2 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <Label htmlFor={`name-${broadcastId}`}>이름</Label>
          <Input
            id={`name-${broadcastId}`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div>
          <Label htmlFor={`price-${broadcastId}`}>가격</Label>
          <Input
            id={`price-${broadcastId}`}
            type="number"
            value={price}
            onChange={(e) => setPrice(Number(e.target.value))}
            min={0}
          />
        </div>
        <div>
          <Label htmlFor={`stock-${broadcastId}`}>재고</Label>
          <Input
            id={`stock-${broadcastId}`}
            type="number"
            value={stock}
            onChange={(e) => setStock(Number(e.target.value))}
            min={0}
          />
        </div>
        <Button type="submit" disabled={pending} className="sm:col-span-4">
          상품 추가
        </Button>
      </form>

      <ul className="space-y-2">
        {list.map((product) => (
          <li
            key={product.id}
            className="flex items-center justify-between gap-2 rounded-lg border p-2 text-sm"
          >
            <div>
              <p className="font-medium">{product.name}</p>
              <p className="text-xs text-muted-foreground">
                {product.price.toLocaleString("ko-KR")}원 · 재고 {product.stock}
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              disabled={pending}
              onClick={() => activate(product)}
            >
              배너로 설정
            </Button>
          </li>
        ))}
      </ul>
      {message ? (
        <p className="text-xs text-muted-foreground" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}
