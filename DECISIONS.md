# Decision Log — Somgo Live

Rational defaults chosen while building. Update as decisions change.

## 2026-07-29 — Step 1: Project setup

| Decision | Choice | Rationale |
|---|---|---|
| Package manager | pnpm 11 | Spec-mandated; `pnpm-workspace.yaml` holds `onlyBuiltDependencies` / `allowBuilds` (pnpm 11 no longer reads `package.json#pnpm`) |
| Next.js version | 14.2.x (App Router) | Spec-mandated; React 18 (not 19) for stable RSC + IVS player compatibility |
| TypeScript | `strict: true` + `noUncheckedIndexedAccess` + `allowJs: false` | Spec quality bar; catch undefined index access early |
| UI kit | shadcn/ui **new-york** + **zinc** base + CSS variables | Spec; classic HSL tokens (not oklch) so Tailwind v3 `hsl(var(--*))` works |
| Brand accent | Primary HSL `346 77% 50%` (live-commerce red/pink) | Avoids generic purple AI default; fits live shopping CTA |
| Fonts | Keep Geist (bundled by create-next-app) for step 1 | Expressive enough; may swap later for brand identity |
| State | Zustand + TanStack Query installed, providers wired | Spec; Query client defaults: 30s stale, no focus refetch |
| Supabase clients | `@supabase/ssr` browser + server + middleware refresh; separate `admin.ts` service role | Official Next.js pattern; admin never shipped to client |
| DB types | Placeholder `lib/types/database.ts` | Filled in step 2 after migrations |
| Env validation | Zod schema in `lib/env.ts` (keys optional at boot) | App can start without secrets for UI shell; APIs throw when missing |
| Folder stubs | `components/live/*`, `lib/realtime`, `lib/ivs`, `lib/toss`, route groups | Spec folder structure ready for steps 4–10 |
| Auth routes | `(auth)/login` route group prepared | Step 3 fills UI |
| Dark mode | Class-based tokens present; default light | Mobile live commerce is light-first; dark optional later |

## Out of scope for step 1

- Schema/RLS, Auth UI, Realtime, IVS, payments, studio — later steps.

## 2026-07-29 — Step 2: Schema + RLS

| Decision | Choice | Rationale |
|---|---|---|
| Broadcast status enum | `idle` / `live` / `ended` | Maps to 대기/라이브/종료; `idle` clearer than `waiting` for pre-go-live |
| Money / stock types | `integer` (KRW won, whole units) | Toss amounts are integers; avoids float rounding |
| Hearts | `hearts` batch rows + `broadcasts.heart_count` counter + `apply_heart_batch()` RPC | Spec “집계용 배칭”; atomic counter for UI without scanning |
| Stream key exposure | Column revoke + `broadcast_host_credentials` security_invoker view | Prevents anon/viewer SELECT of ingest secrets while host can read own |
| Extra table | `broadcast_bans` | Spec ban 처리; not listed explicitly but required for moderation |
| Product soft flag | `products.is_active` | Hide without deleting order history FKs |
| One active banner | Partial unique index on `broadcast_products(broadcast_id) WHERE is_active_banner` | Enforces single “현재 설명 중 상품” |
| One pinned question | Partial unique index on pinned chat messages | Matches viewer top pin UX |
| Profile bootstrap | `auth.users` trigger creates `profiles` + empty `carts` | Cart persists across broadcasts per user |
| Stock RPC | `decrement_product_stock` security definer, grant to `service_role` only | Webhook path only; prevents client oversell |
| Types source | Hand-written `lib/types/database.ts` + `pnpm db:types` for regeneration | Works without linked remote; regenerate against local after `db:reset` |
| Storage | Public buckets `avatars`, `product-thumbnails`; path prefix = `auth.uid()` | Simple RLS folder ownership |
## 2026-07-29 — Step 3: Auth

| Decision | Choice | Rationale |
|---|---|---|
| Auth UI | Single `/login` with Tabs (signin/signup) + Kakao | Mobile-first; fewer routes |
| Form state | React 18 `useFormState` + Server Actions | Matches Next 14 / React 18 stack (not React 19 `useActionState`) |
| Kakao | Supabase Auth provider `kakao` via OAuth redirect `/auth/callback` | Spec; secrets live in Supabase dashboard, not Next.js |
| Host gate | Middleware blocks `/studio` for anon + non-host roles | Defense in depth with RLS later |
| Role at signup | Radio `viewer` \| `host` → `raw_user_meta_data.role` | Trigger copies into `profiles.role` |
| Logged-in `/login` | Redirect home | Avoid double sessions UX |

## 2026-07-29 — Step 4: Realtime abstraction

| Decision | Choice | Rationale |
|---|---|---|
| Transport interface | `RealtimeClient` / `RealtimeChannel` in `lib/realtime/` | Spec: Ably-swappable later via factory only |
| Implementation | Supabase Broadcast (`self: true`) + Presence | Spec; `self: true` enables optimistic local echo |
| Channel name | `live:{broadcastId}` | One room per broadcast |
| Event catalog | `LiveEvents` constants (`chat:message`, `heart:batch`, …) | Prevent string drift between host/viewer |
| Heart batching | `HeartBatcher` 120ms flush, 30/sec cap | Spec rate-limit + coalesce bursts |
| Chat spam | `MessageRateLimiter` 5 / 3s + `containsBannedWord` | Spec 욕설/스팸 필터 baseline |
## 2026-07-29 — Step 5: IVS + VideoPlayer

| Decision | Choice | Rationale |
|---|---|---|
| Channel type | STANDARD + `latencyMode: LOW` | Spec Low-Latency HLS (2–5s) |
| Stage on create | Best-effort `CreateStage`; ignore region failures | Voice ready when realtime region supports it |
| Player | `amazon-ivs-player` + WASM in `/public/ivs` | Official ABR + reconnect on ERROR |
| Mobile aspect | `aspect-[9/16]` default, `sm:aspect-video` | Live commerce mobile-first |
| Autoplay | muted autoplay | Browser autoplay policies |
| Stream key UX | Host credentials view + studio card | Never exposed on public broadcast select |
| Provision timing | On broadcast create (server action) + `/api/ivs/create-channel` retry | One-shot DX for hosts |

## 2026-07-29 — Step 6: Chat / Hearts / Questions

| Decision | Choice | Rationale |
|---|---|---|
| Persistence + fanout | Insert to Postgres then Broadcast (optimistic first) | Durable history + <1s peer sync |
| Heart UX | Local float animation immediately; batch RPC + broadcast | Feels instant under burst taps |
| Question pin | Partial unique index + host action + `question:pin` event | Viewer top banner stays in sync |
| Guest chat | Requires login | Ban/RLS identity; presence guests can watch only |

## 2026-07-29 — Step 7–8: Commerce + Toss

| Decision | Choice | Rationale |
|---|---|---|
| Banner sync | DB `is_active_banner` + `banner:update` broadcast | Spec 1s viewer sync |
| Checkout UX | Bottom sheet dialog (mobile) / centered (sm+) | Does not cover full player permanently |
| Toss SDK | `@tosspayments/tosspayments-sdk` widgets | Official payment widget popup flow |
| Stock | Decrement in confirm API + webhook via `decrement_product_stock` | Oversell prevention; idempotent paid status |
| Order id | `somgo_{timestamp}_{uuid8}` | Toss orderId uniqueness |

## 2026-07-29 — Step 9–11: Voice + Studio + Docs

| Decision | Choice | Rationale |
|---|---|---|
| Voice SDK | `amazon-ivs-web-broadcast` Stage + audio-only | Spec WebRTC <300ms voice |
| Voice signaling | Realtime `voice:request` / `voice:decision` | Host approve/reject/kick without custom WS server |
| Stage optional | UI degrades if `stage_arn` null | Low-latency still works when realtime region fails |
| Studio | Single page composing products, questions, voice, OBS creds | Spec step 10 control surface |
| Docs | Consolidated README + DECISIONS | Spec step 11 ops guide |
