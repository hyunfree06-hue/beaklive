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
