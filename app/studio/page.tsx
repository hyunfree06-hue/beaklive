import type { Metadata } from "next";
import Link from "next/link";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getCurrentProfile } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "스튜디오",
};

export default async function StudioPage() {
  const profile = await getCurrentProfile();

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-6 px-4 py-8">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">호스트 스튜디오</h1>
          <p className="text-sm text-muted-foreground">
            {profile
              ? `${profile.nickname} · 호스트`
              : "방송 제어 대시보드"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/">홈</Link>
          </Button>
          <SignOutButton />
        </div>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>준비 중</CardTitle>
          <CardDescription>
            인증은 연결되었습니다. IVS 채널 생성과 대시보드 컨트롤은 Step 5–10에서
            구현됩니다.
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
