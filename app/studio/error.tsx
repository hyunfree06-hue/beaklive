"use client";

import { useEffect } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function StudioError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[studio]", error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-xl font-bold">스튜디오를 불러오지 못했습니다</h1>
      <p className="text-sm text-muted-foreground">
        잠시 후 다시 시도해 주세요. 문제가 계속되면 다시 로그인해 주세요.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button onClick={reset}>다시 시도</Button>
        <Button asChild variant="outline">
          <Link href="/login?next=/studio">로그인</Link>
        </Button>
        <Button asChild variant="ghost">
          <Link href="/">홈으로</Link>
        </Button>
      </div>
    </main>
  );
}
