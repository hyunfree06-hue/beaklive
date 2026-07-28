import Link from "next/link";
import { Radio, ShoppingBag, Video } from "lucide-react";
import type { ReactNode } from "react";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getCurrentProfile } from "@/lib/auth/session";
import { getPublicEnv } from "@/lib/env";

export default async function HomePage() {
  const env = getPublicEnv();
  const supabaseConfigured = Boolean(env.supabaseUrl && env.supabaseAnonKey);
  const profile = supabaseConfigured ? await getCurrentProfile().catch(() => null) : null;

  return (
    <main className="relative min-h-dvh overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-rose-100 via-background to-background"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.35] [background-image:linear-gradient(to_right,hsl(var(--border))_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border))_1px,transparent_1px)] [background-size:48px_48px]"
      />

      <div className="relative mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-between px-5 py-8 sm:max-w-2xl sm:py-12">
        <header className="space-y-6">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium tracking-wide text-primary">
              LIVE COMMERCE
            </p>
            {profile ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span className="max-w-[10rem] truncate">{profile.nickname}</span>
                <SignOutButton />
              </div>
            ) : null}
          </div>
          <div className="space-y-3">
            <h1 className="font-sans text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              Somgo Live
            </h1>
            <p className="max-w-md text-base text-muted-foreground sm:text-lg">
              실시간 방송·채팅·원클릭 결제까지 한곳에서. 모바일 세로 화면을
              우선으로 설계된 라이브 쇼핑 플랫폼입니다.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {profile ? (
              <>
                {profile.role === "host" ? (
                  <Button asChild size="lg">
                    <Link href="/studio">스튜디오 열기</Link>
                  </Button>
                ) : null}
                <Button asChild variant={profile.role === "host" ? "outline" : "default"} size="lg">
                  <Link href="/live/demo">데모 라이브</Link>
                </Button>
              </>
            ) : (
              <>
                <Button asChild size="lg">
                  <Link href="/login">시작하기</Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link href="/studio">호스트 스튜디오</Link>
                </Button>
              </>
            )}
          </div>
        </header>

        <section
          aria-label="핵심 기능"
          className="mt-10 grid gap-3 sm:grid-cols-3"
        >
          <FeatureCard
            icon={<Video className="size-5 text-primary" aria-hidden />}
            title="IVS 저지연 방송"
            description="OBS RTMP → Low-Latency HLS"
          />
          <FeatureCard
            icon={<Radio className="size-5 text-primary" aria-hidden />}
            title="실시간 인터랙션"
            description="채팅 · 하트 · 질문 큐"
          />
          <FeatureCard
            icon={<ShoppingBag className="size-5 text-primary" aria-hidden />}
            title="원클릭 결제"
            description="Toss Payments 위젯"
          />
        </section>

        <footer className="mt-10 space-y-2 border-t border-border/60 pt-6 text-xs text-muted-foreground">
          <p>
            백엔드:{" "}
            <span
              className={
                supabaseConfigured ? "text-emerald-600" : "text-amber-600"
              }
            >
              {supabaseConfigured
                ? "Supabase 환경변수 감지됨"
                : ".env.local에 Supabase 키를 설정하세요"}
            </span>
          </p>
          <p>
            설정 가이드는{" "}
            <code className="rounded bg-muted px-1 py-0.5">.env.example</code>{" "}
            · 결정 로그는{" "}
            <code className="rounded bg-muted px-1 py-0.5">DECISIONS.md</code>
          </p>
        </footer>
      </div>
    </main>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Card className="border-border/70 bg-background/80 shadow-none backdrop-blur">
      <CardHeader className="space-y-3 p-4">
        <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10">
          {icon}
        </div>
        <CardTitle className="text-sm">{title}</CardTitle>
        <CardDescription className="text-xs">{description}</CardDescription>
      </CardHeader>
    </Card>
  );
}
