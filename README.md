# Somgo Live

프로덕션 목표의 **라이브 커머스 스트리밍** 웹 앱 (Next.js 14 · Supabase · AWS IVS · Toss Payments).

## 현재 진행

| Step | 내용 | 상태 |
|------|------|------|
| 1 | 프로젝트 셋업 (Next/TS/Tailwind/shadcn/Supabase 연결) | ✅ |
| 2 | Supabase 스키마/RLS 마이그레이션 | ⏳ |
| 3 | Auth (이메일 + 카카오) | ⏳ |
| 4 | Realtime 추상화 | ⏳ |
| 5–11 | IVS · 채팅 · 커머스 · 결제 · 보이스 · 스튜디오 · 마감 | ⏳ |

결정 사항: [`DECISIONS.md`](./DECISIONS.md)

## 로컬 실행 (Step 1)

### 요구 사항

- Node.js 20+
- pnpm 9+ (권장: 번들에 포함된 pnpm 11)

### 설치

```bash
pnpm install
cp .env.example .env.local
# .env.local 에 Supabase / AWS / Toss 값을 채웁니다 (Step 1은 UI만 확인 가능)
pnpm dev
```

브라우저: [http://localhost:3000](http://localhost:3000)

### 스크립트

```bash
pnpm dev        # 개발 서버
pnpm build      # 프로덕션 빌드
pnpm start      # 빌드 결과 실행
pnpm lint
pnpm typecheck
```

### 환경 변수

모든 키는 [`.env.example`](./.env.example)에 문서화되어 있습니다.

| 변수 | 용도 |
|------|------|
| `NEXT_PUBLIC_SUPABASE_*` / `SUPABASE_SERVICE_ROLE_KEY` | DB · Auth · Realtime · Storage |
| `AWS_*` | IVS 채널/스테이지 프로비저닝 |
| `NEXT_PUBLIC_TOSS_CLIENT_KEY` / `TOSS_SECRET_KEY` | 결제 위젯 · 승인 · 웹훅 |

Step 1에서는 Supabase 키가 없어도 홈/로그인/스튜디오 셸이 렌더됩니다. API·Auth는 키가 필요합니다.

## 아키텍처 (목표)

```
[호스트] --RTMP--> [AWS IVS Channel] --Low-Latency HLS--> [시청자]
[호스트/게스트 보이스] <--WebRTC--> [IVS Real-Time Stage]
[채팅/하트/질문/배너] <--Broadcast/Presence--> [Supabase Realtime]
[상품/주문/결제] --> [Next.js Route Handlers] --> [Supabase] + [Toss]
```

## AWS IVS / Toss 설정

상세 가이드는 Step 5(IVS)·Step 8(Toss)·Step 11(README 마감)에서 확장합니다. 지금은 `.env.example` 주석을 참고하세요.

## 라이선스

Private — Somgo Live
