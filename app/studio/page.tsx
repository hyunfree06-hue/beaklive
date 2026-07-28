import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "스튜디오",
};

export default function StudioPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-6 px-4 py-8">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">호스트 스튜디오</h1>
          <p className="text-sm text-muted-foreground">
            방송 제어 · 상품 · 질문 · 보이스는 Step 10에서 연결됩니다.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/">홈</Link>
        </Button>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>준비 중</CardTitle>
          <CardDescription>
            Step 1에서는 라우트와 레이아웃만 구성합니다. IVS 채널 생성과 대시보드
            컨트롤은 이후 단계에서 구현됩니다.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="list-inside list-disc space-y-1 text-sm text-muted-foreground">
            <li>방송 생성 / 상태 전환</li>
            <li>상품 배너 선택</li>
            <li>질문 큐 핀</li>
            <li>보이스 게스트 승인</li>
          </ul>
        </CardContent>
      </Card>
    </main>
  );
}
