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
  title: "로그인",
};

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-rose-50 via-background to-background px-4">
      <Card className="w-full max-w-md shadow-sm">
        <CardHeader>
          <CardTitle>로그인</CardTitle>
          <CardDescription>
            이메일 · 카카오 로그인은 Step 3에서 연결됩니다. 지금은 라우트
            셸만 준비되어 있습니다.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Button disabled aria-disabled="true">
            이메일로 계속하기
          </Button>
          <Button variant="outline" disabled aria-disabled="true">
            카카오로 계속하기
          </Button>
          <Button asChild variant="ghost">
            <Link href="/">홈으로</Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
