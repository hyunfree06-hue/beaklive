import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AuthForms } from "@/components/auth/auth-forms";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getCurrentProfile } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "로그인",
};

type LoginPageProps = {
  searchParams: { error?: string; next?: string };
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const profile = await getCurrentProfile().catch(() => null);
  if (profile) {
    const next = searchParams.next;
    redirect(
      next && next.startsWith("/") && !next.startsWith("//") ? next : "/",
    );
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-rose-50 via-background to-background px-4 py-10">
      <Card className="w-full max-w-md shadow-sm">
        <CardHeader className="space-y-2">
          <p className="text-sm font-semibold text-primary">Somgo Live</p>
          <CardTitle>로그인</CardTitle>
          <CardDescription>
            이메일 또는 카카오로 입장하세요. 호스트는 회원가입 시 역할을
            선택하세요.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <AuthForms
            errorCode={searchParams.error}
            next={
              searchParams.next &&
              searchParams.next.startsWith("/") &&
              !searchParams.next.startsWith("//")
                ? searchParams.next
                : "/"
            }
          />
          <p className="text-center text-xs text-muted-foreground">
            <Link href="/" className="underline-offset-4 hover:underline">
              홈으로 돌아가기
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
