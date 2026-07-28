"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { Button } from "@/components/ui/button";

export function PaymentSuccessClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");
  const [message, setMessage] = useState("결제 확인 중…");

  const broadcastId = searchParams.get("broadcastId");
  const paymentKey = searchParams.get("paymentKey");
  const orderId = searchParams.get("orderId");
  const amount = searchParams.get("amount");

  useEffect(() => {
    async function confirm() {
      if (!paymentKey || !orderId || !amount) {
        setStatus("error");
        setMessage("결제 정보가 없습니다");
        return;
      }

      const response = await fetch("/api/payments/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentKey,
          orderId,
          amount: Number(amount),
        }),
      });
      const json: unknown = await response.json();
      if (!response.ok) {
        setStatus("error");
        setMessage(
          typeof json === "object" &&
            json &&
            "error" in json &&
            typeof (json as { error: unknown }).error === "string"
            ? (json as { error: string }).error
            : "결제 확인 실패",
        );
        return;
      }
      setStatus("ok");
      setMessage("결제가 완료되었습니다");
    }

    void confirm();
  }, [paymentKey, orderId, amount]);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-2xl font-bold">
        {status === "ok" ? "결제 성공" : status === "error" ? "결제 오류" : "확인 중"}
      </h1>
      <p className="text-sm text-muted-foreground">{message}</p>
      <div className="flex gap-2">
        {broadcastId ? (
          <Button onClick={() => router.push(`/live/${broadcastId}`)}>
            방송으로 돌아가기
          </Button>
        ) : (
          <Button onClick={() => router.push("/")}>홈으로</Button>
        )}
      </div>
    </main>
  );
}
