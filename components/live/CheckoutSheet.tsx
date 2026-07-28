"use client";

import { useEffect, useRef, useState } from "react";
import { loadTossPayments, type TossPaymentsWidgets } from "@tosspayments/tosspayments-sdk";

import { addToCartAction } from "@/lib/products/actions";
import { prepareOrderAction } from "@/lib/orders/actions";
import type { BannerProduct } from "@/components/live/ProductBanner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type CheckoutSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: BannerProduct | null;
  broadcastId: string;
  userId?: string;
};

export function CheckoutSheet({
  open,
  onOpenChange,
  product,
  broadcastId,
  userId,
}: CheckoutSheetProps) {
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const widgetsRef = useRef<TossPaymentsWidgets | null>(null);
  const [widgetReady, setWidgetReady] = useState(false);

  useEffect(() => {
    if (!open) {
      setQuantity(1);
      setMessage(null);
      setWidgetReady(false);
      widgetsRef.current = null;
    }
  }, [open, product?.id]);

  async function ensureWidget(amount: number) {
    const clientKey = process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY;
    if (!clientKey) {
      throw new Error("결제를 준비할 수 없습니다. 잠시 후 다시 시도해 주세요.");
    }
    const toss = await loadTossPayments(clientKey);
    const widgets = toss.widgets({ customerKey: userId ?? "guest" });
    await widgets.setAmount({ currency: "KRW", value: amount });
    await widgets.renderPaymentMethods({
      selector: "#toss-payment-methods",
      variantKey: "DEFAULT",
    });
    await widgets.renderAgreement({
      selector: "#toss-agreement",
      variantKey: "AGREEMENT",
    });
    widgetsRef.current = widgets;
    setWidgetReady(true);
  }

  async function onBuy() {
    if (!product || !userId) {
      setMessage("구매하려면 로그인하세요");
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const prepared = await prepareOrderAction({
        broadcastId,
        productId: product.id,
        quantity,
      });
      if (!prepared.ok) {
        setMessage(prepared.message);
        return;
      }

      if (!widgetsRef.current) {
        await ensureWidget(prepared.amount);
      } else {
        await widgetsRef.current.setAmount({
          currency: "KRW",
          value: prepared.amount,
        });
      }

      const appUrl =
        process.env.NEXT_PUBLIC_APP_URL ?? window.location.origin;
      await widgetsRef.current!.requestPayment({
        orderId: prepared.tossOrderId,
        orderName: prepared.orderName,
        successUrl: `${appUrl}/payments/success?broadcastId=${broadcastId}`,
        failUrl: `${appUrl}/payments/fail?broadcastId=${broadcastId}`,
        customerName: prepared.customerName,
      });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "결제 시작 실패");
    } finally {
      setBusy(false);
    }
  }

  async function onAddCart() {
    if (!product || !userId) {
      setMessage("장바구니에 담으려면 로그인하세요");
      return;
    }
    setBusy(true);
    const result = await addToCartAction({
      productId: product.id,
      quantity,
      broadcastId,
    });
    setBusy(false);
    setMessage(result.ok ? "장바구니에 담았습니다" : result.message);
  }

  useEffect(() => {
    if (!open || !product || !userId) return;
    const amount = product.price * quantity;
    void ensureWidget(amount).catch((err: unknown) => {
      setMessage(err instanceof Error ? err.message : "위젯 로드 실패");
    });
    // intentionally only when sheet opens for a product
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, product?.id, userId]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{product?.name ?? "상품"}</DialogTitle>
          <DialogDescription>
            {product
              ? `${product.price.toLocaleString("ko-KR")}원 · 재고 ${product.stock}`
              : "상품을 선택하세요"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="qty">수량</Label>
            <Input
              id="qty"
              type="number"
              min={1}
              max={Math.max(1, product?.stock ?? 1)}
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value) || 1)}
            />
          </div>

          <div id="toss-payment-methods" className="min-h-16" />
          <div id="toss-agreement" className="min-h-8" />

          <div className="flex gap-2">
            <Button
              className="flex-1"
              disabled={busy || !product || !widgetReady}
              onClick={() => void onBuy()}
            >
              {busy ? "처리 중…" : "구매하기"}
            </Button>
            <Button
              variant="outline"
              disabled={busy || !product}
              onClick={() => void onAddCart()}
            >
              담기
            </Button>
          </div>
          {message ? (
            <p className="text-sm text-muted-foreground" role="status">
              {message}
            </p>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
