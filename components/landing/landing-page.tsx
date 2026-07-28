"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Radio,
  ShoppingBag,
  Sparkles,
  Video,
} from "lucide-react";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { PhoneMockup } from "@/components/landing/phone-mockup";
import { Button } from "@/components/ui/button";
import type { Profile } from "@/lib/types";

const SHOWCASES = [
  {
    title: "뷰티 특가 라이브",
    viewers: "2.4천",
    tone: "from-rose-800 via-rose-600 to-orange-400",
  },
  {
    title: "주방가전 올킬",
    viewers: "1.1천",
    tone: "from-stone-800 via-amber-700 to-rose-500",
  },
  {
    title: "패션 신상 공개",
    viewers: "3.8천",
    tone: "from-zinc-900 via-rose-900 to-rose-500",
  },
  {
    title: "홈리빙 클리어런스",
    viewers: "890",
    tone: "from-neutral-800 via-rose-700 to-pink-400",
  },
];

const FEATURES = [
  {
    icon: Video,
    title: "저지연 라이브 방송",
    description: "수만 명도 끊김 없이. 선명한 화질로 상품을 보여 주세요.",
    mock: "broadcast",
  },
  {
    icon: Radio,
    title: "실시간 인터랙션",
    description: "채팅·하트·질문으로 시청자와 바로 소통하세요.",
    mock: "chat",
  },
  {
    icon: ShoppingBag,
    title: "원클릭 결제",
    description: "방송 중 바로 구매. 결제도 방송 화면을 가리지 않습니다.",
    mock: "pay",
  },
] as const;

const STEPS = [
  {
    step: "01",
    title: "호스트로 가입",
    description: "이메일 또는 카카오로 시작하고 호스트 역할을 선택하세요.",
  },
  {
    step: "02",
    title: "방송 개설",
    description: "스튜디오에서 방송을 만들고 상품을 연결하세요.",
  },
  {
    step: "03",
    title: "판매 시작",
    description: "라이브를 켜고 배너 상품을 바꾸며 바로 판매하세요.",
  },
];

function Section({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.section
      initial={reduce ? false : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12, margin: "0px 0px -80px 0px" }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.section>
  );
}

function FeatureMock({ kind }: { kind: (typeof FEATURES)[number]["mock"] }) {
  if (kind === "broadcast") {
    return (
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-zinc-900">
        <div className="absolute inset-0 bg-gradient-to-br from-rose-900 via-zinc-900 to-black" />
        <div className="absolute left-3 top-3 rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
          LIVE
        </div>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3">
          <div className="h-2 w-2/3 rounded bg-white/30" />
          <div className="mt-2 h-2 w-1/3 rounded bg-white/20" />
        </div>
      </div>
    );
  }
  if (kind === "chat") {
    return (
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-zinc-950 p-3">
        <div className="space-y-2">
          {["방금 주문했어요!", "재고 있나요?", "색깔 예쁘네요"].map((t, i) => (
            <div
              key={t}
              className="rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] text-white/90"
              style={{ marginLeft: i === 1 ? 12 : 0 }}
            >
              {t}
            </div>
          ))}
        </div>
        <Heart className="absolute bottom-3 right-3 size-6 fill-rose-500 text-rose-500 opacity-90" />
      </div>
    );
  }
  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-gradient-to-br from-zinc-100 to-zinc-200 p-3">
      <div className="rounded-lg border border-zinc-300/80 bg-white p-3 shadow-sm">
        <div className="mb-2 h-16 rounded-md bg-gradient-to-br from-rose-200 to-rose-400/80" />
        <div className="h-2 w-3/4 rounded bg-zinc-200" />
        <div className="mt-2 h-2 w-1/3 rounded bg-rose-300" />
        <div className="mt-3 h-8 rounded-full bg-rose-700" />
      </div>
    </div>
  );
}

function Heart({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="currentColor"
      aria-hidden
    >
      <path d="M12 21s-6.7-4.35-9.33-8.1C.5 9.9 1.2 6.2 4.2 4.7 6.1 3.7 8.4 4.2 12 7.1c3.6-2.9 5.9-3.4 7.8-2.4 3 1.5 3.7 5.2 1.53 8.2C18.7 16.65 12 21 12 21z" />
    </svg>
  );
}

export function LandingPage({ profile }: { profile: Profile | null }) {
  const reduce = useReducedMotion();

  return (
    <div className="relative min-h-dvh bg-[#faf8f7] text-zinc-900">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[70vh] overflow-hidden"
      >
        <motion.div
          className="absolute -left-24 top-10 size-72 rounded-full bg-rose-400/30 blur-3xl"
          animate={reduce ? undefined : { x: [0, 40, 0], y: [0, 20, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute right-0 top-24 size-96 rounded-full bg-rose-900/15 blur-3xl"
          animate={reduce ? undefined : { x: [0, -30, 0], y: [0, 35, 0] }}
          transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
        />
        <div className="absolute inset-0 opacity-[0.35] mix-blend-multiply [background-image:url('data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22n%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.8%22 numOctaves=%222%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22 opacity=%220.45%22/%3E%3C/svg%3E')]" />
      </div>

      <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/" className="text-lg font-bold tracking-tight text-rose-800">
          Somgo Live
        </Link>
        <nav className="flex items-center gap-2 text-sm">
          {profile ? (
            <>
              <span className="hidden max-w-[8rem] truncate text-zinc-500 sm:inline">
                {profile.nickname}
              </span>
              {profile.role === "host" ? (
                <Button asChild size="sm" variant="outline">
                  <Link href="/studio">스튜디오</Link>
                </Button>
              ) : null}
              <SignOutButton />
            </>
          ) : (
            <Button asChild size="sm" variant="ghost">
              <Link href="/login">로그인</Link>
            </Button>
          )}
        </nav>
      </header>

      {/* Hero — brand + headline + copy + CTA + phone */}
      <section className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pb-16 pt-6 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8 lg:pb-24 lg:pt-10">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="space-y-7"
        >
          <p className="inline-flex items-center gap-2 rounded-full border border-rose-200/80 bg-white/70 px-3 py-1 text-xs font-medium text-rose-800 shadow-sm backdrop-blur">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-rose-500 opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-rose-600" />
            </span>
            라이브 커머스 플랫폼
          </p>

          <div className="space-y-4">
            <h1 className="text-[2.75rem] font-bold leading-[1.05] tracking-[-0.04em] text-zinc-950 sm:text-6xl lg:text-7xl">
              Somgo Live
            </h1>
            <p className="max-w-md text-base leading-relaxed text-zinc-600 sm:text-lg">
              방송하고, 소통하고, 바로 판매하세요.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            {profile ? (
              <>
                {profile.role === "host" ? (
                  <Button
                    asChild
                    size="lg"
                    className="h-12 rounded-full px-7 shadow-lg shadow-rose-900/20 transition-transform hover:scale-[1.03] hover:shadow-xl hover:shadow-rose-900/25"
                  >
                    <Link href="/studio">
                      스튜디오 열기
                      <ArrowRight className="size-4" />
                    </Link>
                  </Button>
                ) : (
                  <Button
                    asChild
                    size="lg"
                    className="h-12 rounded-full px-7 shadow-lg shadow-rose-900/20 transition-transform hover:scale-[1.03]"
                  >
                    <Link href="/login">시작하기</Link>
                  </Button>
                )}
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-12 rounded-full border-zinc-300 bg-white/80 px-7 transition-transform hover:scale-[1.03] hover:shadow-md"
                >
                  <Link href="/studio">호스트 스튜디오</Link>
                </Button>
              </>
            ) : (
              <>
                <Button
                  asChild
                  size="lg"
                  className="h-12 rounded-full px-7 shadow-lg shadow-rose-900/20 transition-transform hover:scale-[1.03] hover:shadow-xl hover:shadow-rose-900/25"
                >
                  <Link href="/login">
                    시작하기
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-12 rounded-full border-zinc-300 bg-white/80 px-7 transition-transform hover:scale-[1.03] hover:shadow-md"
                >
                  <Link href="/studio">호스트 스튜디오</Link>
                </Button>
              </>
            )}
          </div>
        </motion.div>

        <motion.div
          initial={reduce ? false : { opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.12 }}
          className="flex justify-center lg:justify-end"
        >
          <PhoneMockup />
        </motion.div>
      </section>

      {/* Social proof strip */}
      <Section className="relative z-10 border-y border-rose-100/80 bg-white/60 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <div className="flex items-center gap-2 text-sm font-medium text-zinc-800">
            <Sparkles className="size-4 text-rose-700" aria-hidden />
            지금 라이브 중{" "}
            <span className="text-rose-700">1,240</span>개
          </div>
          <div className="flex flex-wrap gap-2">
            {["뷰티", "패션", "가전", "푸드", "리빙"].map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs text-zinc-600"
              >
                {tag}
              </span>
            ))}
          </div>
          <p className="text-xs text-zinc-500 sm:text-sm">
            오늘 누적 시청{" "}
            <span className="font-semibold text-zinc-800">128만</span>
          </p>
        </div>
      </Section>

      {/* Popular broadcasts */}
      <Section className="relative z-10 mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <div className="mb-10 max-w-xl space-y-3">
          <h2 className="text-3xl font-bold tracking-[-0.03em] text-zinc-950 sm:text-4xl">
            지금 인기 라이브
          </h2>
          <p className="text-zinc-600">
            실시간으로 뜨는 방송을 둘러보고, 바로 입장해 보세요.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {SHOWCASES.map((item) => (
            <article
              key={item.title}
              className="group overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-zinc-200/80 transition duration-300 hover:-translate-y-1 hover:shadow-lg"
            >
              <div
                className={`relative aspect-[3/4] bg-gradient-to-br ${item.tone}`}
              >
                <span className="absolute left-2.5 top-2.5 rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  LIVE
                </span>
                <span className="absolute bottom-2.5 left-2.5 rounded-full bg-black/50 px-2 py-0.5 text-[10px] text-white backdrop-blur">
                  시청 {item.viewers}
                </span>
              </div>
              <div className="p-3">
                <h3 className="truncate text-sm font-semibold text-zinc-900">
                  {item.title}
                </h3>
              </div>
            </article>
          ))}
        </div>
      </Section>

      {/* Features */}
      <Section className="relative z-10 bg-zinc-950 py-20 text-white">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="mb-12 max-w-xl space-y-3">
            <h2 className="text-3xl font-bold tracking-[-0.03em] sm:text-4xl">
              라이브 판매에 필요한 모든 것
            </h2>
            <p className="text-zinc-400">
              방송부터 결제까지, 한 화면에서 끊기지 않게.
            </p>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <article
                  key={feature.title}
                  className="group rounded-2xl border border-white/10 bg-white/[0.03] p-5 shadow-none transition duration-300 hover:-translate-y-1.5 hover:border-rose-500/40 hover:bg-white/[0.05] hover:shadow-[0_20px_50px_-20px_rgba(225,29,72,0.45)]"
                >
                  <div className="mb-4 flex items-center gap-3">
                    <div className="relative flex size-11 items-center justify-center">
                      <span
                        aria-hidden
                        className="absolute inset-0 rounded-full bg-gradient-to-br from-rose-500/40 to-rose-900/20 blur-[2px] transition group-hover:scale-110"
                      />
                      <span className="relative flex size-11 items-center justify-center rounded-full bg-gradient-to-br from-rose-600 to-rose-900">
                        <Icon className="size-5 text-white" aria-hidden />
                      </span>
                    </div>
                    <h3 className="text-lg font-semibold tracking-tight">
                      {feature.title}
                    </h3>
                  </div>
                  <FeatureMock kind={feature.mock} />
                  <p className="mt-4 text-sm leading-relaxed text-zinc-400">
                    {feature.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </Section>

      {/* How it works */}
      <Section className="relative z-10 mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <div className="mb-12 max-w-xl space-y-3">
          <h2 className="text-3xl font-bold tracking-[-0.03em] text-zinc-950 sm:text-4xl">
            어떻게 시작하나요
          </h2>
          <p className="text-zinc-600">세 단계면 첫 판매를 시작할 수 있습니다.</p>
        </div>
        <ol className="grid gap-8 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.step} className="relative space-y-3">
              {index < STEPS.length - 1 ? (
                <div
                  aria-hidden
                  className="absolute left-[3.25rem] top-5 hidden h-px w-[calc(100%-2rem)] bg-gradient-to-r from-rose-300 to-transparent md:block"
                />
              ) : null}
              <p className="text-sm font-bold tracking-widest text-rose-700">
                {step.step}
              </p>
              <h3 className="text-xl font-semibold tracking-tight text-zinc-950">
                {step.title}
              </h3>
              <p className="text-sm leading-relaxed text-zinc-600">
                {step.description}
              </p>
            </li>
          ))}
        </ol>
      </Section>

      {/* Bottom CTA */}
      <Section className="relative z-10 px-5 pb-20 sm:px-8">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-gradient-to-br from-rose-900 via-rose-800 to-zinc-950 px-8 py-14 text-center text-white shadow-2xl shadow-rose-900/30 sm:px-16 sm:py-16">
          <div
            aria-hidden
            className="absolute -right-16 -top-16 size-56 rounded-full bg-rose-500/30 blur-3xl"
          />
          <div
            aria-hidden
            className="absolute -bottom-20 -left-10 size-64 rounded-full bg-rose-400/20 blur-3xl"
          />
          <div className="relative space-y-6">
            <h2 className="text-3xl font-bold tracking-[-0.03em] sm:text-4xl">
              지금 바로 라이브를 시작하세요
            </h2>
            <p className="mx-auto max-w-md text-rose-100/85">
              호스트 스튜디오에서 방송·상품·결제를 한곳에서 운영할 수 있습니다.
            </p>
            <Button
              asChild
              size="lg"
              className="h-12 rounded-full bg-white px-8 text-rose-900 shadow-lg transition-transform hover:scale-[1.03] hover:bg-rose-50"
            >
              <Link href={profile ? "/studio" : "/login"}>
                지금 시작하기
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </div>
      </Section>

      <footer className="relative z-10 border-t border-zinc-200/80 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div>
            <p className="text-base font-bold tracking-tight text-rose-800">
              Somgo Live
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              © {new Date().getFullYear()} Somgo Live. All rights reserved.
            </p>
          </div>
          <div className="flex flex-wrap gap-5 text-sm text-zinc-500">
            <Link href="/login" className="hover:text-zinc-900">
              로그인
            </Link>
            <Link href="/studio" className="hover:text-zinc-900">
              스튜디오
            </Link>
            <Link href="/login" className="hover:text-zinc-900">
              시작하기
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
