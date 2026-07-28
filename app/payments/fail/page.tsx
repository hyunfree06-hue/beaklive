"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";

function FailInner() {
  const params = useSearchParams();
  const broadcastId = params.get("broadcastId");
  const message = params.get("message") ?? "결제가 취소되었거나 실패했습니다";

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-2xl font-bold">결제 실패</h1>
      <p className="text-sm text-muted-foreground">{message}</p>
      <Button asChild>
        <Link href={broadcastId ? `/live/${broadcastId}` : "/"}>돌아가기</Link>
      </Button>
    </main>
  );
}

export default function PaymentFailPage() {
  return (
    <Suspense fallback={<main className="p-8 text-center">로딩…</main>}>
      <FailInner />
    </Suspense>
  );
}
