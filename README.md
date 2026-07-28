# Somgo Live

프로덕션 목표의 **라이브 커머스 스트리밍** 웹 앱 (Next.js 14 · Supabase · AWS IVS · Toss Payments).

## 현재 진행

| Step | 내용 | 상태 |
|------|------|------|
| 1 | 프로젝트 셋업 (Next/TS/Tailwind/shadcn/Supabase 연결) | ✅ |
| 2 | Supabase 스키마/RLS 마이그레이션 | ✅ |
| 3 | Auth (이메일 + 카카오) | ✅ |
| 4 | Realtime 추상화 | ✅ |
| 5 | IVS 채널 + VideoPlayer | ✅ |
| 6 | 채팅 · 하트 · 질문 큐 | ✅ |
| 7 | 상품 배너 · 장바구니 | ✅ |
| 8 | Toss 결제 · 웹훅 · 재고 | ✅ |
| 9–11 | 보이스 · 스튜디오 마감 · README | ⏳ |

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

## 데이터베이스 (Step 2)

마이그레이션: `supabase/migrations/`

```bash
# Docker 필요
pnpm db:start
pnpm db:reset          # 마이그레이션 + seed 적용
pnpm db:types          # 로컬 DB에서 타입 재생성 (database.generated.ts)
pnpm db:status
```

원격 Supabase에 적용:

```bash
pnpm dlx supabase link --project-ref <project-ref>
pnpm dlx supabase db push
```

주요 테이블: `profiles`, `broadcasts`, `products`, `broadcast_products`, `chat_messages`, `hearts`, `broadcast_bans`, `carts`, `cart_items`, `orders`, `order_items`  
RPC: `apply_heart_batch`, `decrement_product_stock`  
호스트 전용 스트림키 뷰: `broadcast_host_credentials`

## 인증 (Step 3)

1. Supabase Dashboard → Authentication → Providers
   - **Email** 활성화 (원하면 Confirm email 끄면 로컬이 편함)
   - **Kakao** 활성화: [Kakao Developers](https://developers.kakao.com/) 앱의 REST API 키 / Client Secret 입력
2. Redirect URLs에 추가:
   - `http://localhost:3000/auth/callback`
   - 프로덕션: `https://<domain>/auth/callback`
3. Kakao 콘솔에도 동일 Redirect URI 등록 (`https://<project>.supabase.co/auth/v1/callback`)

테스트: `/login`에서 회원가입(호스트) → `/studio` 접근. 시청자 계정은 스튜디오에서 홈으로 리다이렉트됩니다.

## Realtime (Step 4)

- 인터페이스: `lib/realtime/interface.ts`
- Supabase 구현: `lib/realtime/supabase-client.ts` + `createRealtimeClient()`
- 훅: `hooks/use-live-room-channel.ts`
- 채널명: `live:{broadcastId}`
- 이벤트: `LiveEvents` (`chat:message`, `heart:batch`, `banner:update`, …)

Ably 교체 시 `lib/realtime/factory.ts`의 구현체만 바꾸면 됩니다.

## AWS IVS (Step 5)

1. IAM 사용자에 `ivs:*` (최소: CreateChannel, CreateStreamKey, DeleteChannel, GetStream) 및 Real-Time용 `ivs-realtime:CreateStage`, `CreateParticipantToken` 권한
2. `.env.local`에 `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION=ap-northeast-2` 설정
3. Real-Time Stages가 서울 미지원이면 `AWS_IVS_REALTIME_REGION=us-east-1`
4. 스튜디오에서 방송 생성 → OBS에 RTMPS URL + 스트림 키 입력 → 스튜디오에서 **라이브 시작** → `/live/{id}`에서 재생

플레이어 WASM: `public/ivs/` (패키지 assets 복사본)

## Toss Payments (Step 8)

1. [Toss Payments 개발자센터](https://developers.tosspayments.com/)에서 테스트 키 발급
2. `.env.local`에 `NEXT_PUBLIC_TOSS_CLIENT_KEY`, `TOSS_SECRET_KEY` 설정
3. 성공/실패 URL: `/payments/success`, `/payments/fail`
4. 웹훅: `/api/payments/webhook` (결제 완료 시 재고 차감 백업 경로)
5. 테스트 카드로 배너 → 구매하기 → 위젯 결제 → 주문 `paid` + 재고 감소 확인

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
