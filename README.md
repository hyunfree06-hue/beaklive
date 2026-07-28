# Somgo Live

프로덕션 목표의 **라이브 커머스 스트리밍** 웹 앱  
(Next.js 14 · Supabase · AWS IVS · Toss Payments)

## 기능 현황

| Step | 내용 | 상태 |
|------|------|------|
| 1 | 프로젝트 셋업 | ✅ |
| 2 | Supabase 스키마/RLS | ✅ |
| 3 | Auth (이메일 + 카카오) | ✅ |
| 4 | Realtime 추상화 | ✅ |
| 5 | IVS Low-Latency + VideoPlayer | ✅ |
| 6 | 채팅 · 하트 · 질문 큐 | ✅ |
| 7 | 상품 배너 · 장바구니 | ✅ |
| 8 | Toss 결제 · 웹훅 · 재고 | ✅ |
| 9 | IVS Real-Time 보이스 | ✅ |
| 10 | 스튜디오 통합 제어 | ✅ |
| 11 | README / 운영 가이드 | ✅ |

결정 로그: [`DECISIONS.md`](./DECISIONS.md)

## 빠른 시작

```bash
pnpm install
cp .env.example .env.local
# Supabase / AWS / Toss 값 입력
pnpm db:start && pnpm db:reset   # Docker + Supabase CLI
pnpm dev
```

- 앱: http://localhost:3000  
- 로그인 → 호스트 회원가입 → `/studio`  
- 방송 생성 → OBS RTMPS 송출 → 라이브 시작 → `/live/{id}`

## 환경 변수

[`.env.example`](./.env.example) 참고.

| 그룹 | 키 |
|------|-----|
| App | `NEXT_PUBLIC_APP_URL` |
| Supabase | `NEXT_PUBLIC_SUPABASE_*`, `SUPABASE_SERVICE_ROLE_KEY` |
| AWS IVS | `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, optional `AWS_IVS_REALTIME_REGION` |
| Toss | `NEXT_PUBLIC_TOSS_CLIENT_KEY`, `TOSS_SECRET_KEY` |

## 아키텍처

```
[호스트] --RTMP--> [AWS IVS Channel] --Low-Latency HLS--> [시청자]
[호스트/게스트 보이스] <--WebRTC--> [IVS Real-Time Stage]
[채팅/하트/질문/배너] <--Broadcast/Presence--> [Supabase Realtime]
[상품/주문/결제] --> [Route Handlers] --> [Supabase] + [Toss]
```

Realtime 교체 포인트: `lib/realtime/factory.ts`

## Supabase

```bash
pnpm db:start
pnpm db:reset
pnpm db:types   # → lib/types/database.generated.ts
pnpm dlx supabase link --project-ref <ref>
pnpm dlx supabase db push
```

Auth Providers: Email + Kakao  
Redirect: `http://localhost:3000/auth/callback`  
Kakao 콘솔 Redirect: `https://<project>.supabase.co/auth/v1/callback`

## AWS IVS

1. IAM: `ivs:CreateChannel`, `CreateStreamKey`, `DeleteChannel`, `GetStream`, `GetChannel`, `ListStreamKeys`, `GetStreamKey`  
   Real-Time: `ivs-realtime:CreateStage`, `CreateParticipantToken`, `DeleteStage`
2. `AWS_REGION=ap-northeast-2` (Low-Latency)  
   Stages 미지원 시 `AWS_IVS_REALTIME_REGION=us-east-1`
3. 스튜디오에서 방송 생성 시 채널(+가능하면 Stage) 자동 발급  
   `CreateChannel`이 반환한 stream key를 재사용합니다 (채널당 키 1개 quota).
4. OBS: 서버 `rtmps://{ingestEndpoint}:443/app/` + 스트림 키
5. 시청: `/live/{id}` — `amazon-ivs-player` (WASM: `public/ivs/`)

테스트로 쌓인 orphan 채널 정리:

```bash
pnpm ivs:cleanup           # 목록만
pnpm ivs:cleanup:delete    # 삭제
```

## Toss Payments

1. 테스트 클라이언트/시크릿 키를 `.env.local`에 설정
2. 배너 → 구매하기 → 위젯 → `/payments/success`에서 confirm
3. 웹훅 백업: `POST /api/payments/webhook` (재고 `decrement_product_stock`)
4. 테스트 카드로 `orders.status=paid` + 재고 감소 확인

## 실시간 UX 테스트

1. 두 브라우저에서 같은 `/live/{id}` 접속
2. 채팅/하트 1초 내 상호 반영
3. 스튜디오에서 배너 상품 변경 → 시청자 배너 갱신
4. 질문 핀 → 시청자 상단 고정 배너
5. 보이스: 시청자 발언 요청 → 호스트 승인 → 양방향 오디오

## 스크립트

```bash
pnpm dev
pnpm build && pnpm start
pnpm lint
pnpm typecheck
pnpm db:start | db:reset | db:status | db:types
```

## 폴더 맵

- `app/live/[broadcastId]` — 시청자 라이브 룸
- `app/studio` — 호스트 대시보드
- `components/live/*` — 플레이어/채팅/하트/배너/결제/보이스
- `lib/realtime` — Broadcast/Presence 추상화
- `lib/ivs` — AWS IVS 프로비저닝
- `lib/toss` — 결제 confirm/조회
- `supabase/migrations` — 스키마 + RLS
