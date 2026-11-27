# ReMarket Implementation Status

**Current Phase:** P08-P09; P05-P07/P08/P09 tiếp tục có phần internal cần live/runtime evidence
**Overall Progress:** Khoảng 55% internal implementation (external criteria chưa PASS)

## Phase Tracking

| Phase | Description | Status | Evidence | Next Action |
|---|---|---|---|---|
| **P00** | Environment check, scaffolding, dependencies, scripts | PASS | package.json, pnpm-lock.yaml, src/*, configs | Lint/typecheck/test evidence đã chạy |
| **P01** | Foundation (Expo, Router, Paper MD3, Supabase init) | PASS | Root layout, Tabs, Supabase config, valid assets, web export PASS | Android/iOS runtime smoke vẫn cần thiết bị |
| **P02** | Clean Architecture scaffold + DI | PASS | Domain/Data/Presentation, DI, dependency-cruiser, 6 unit tests | Tiếp tục thêm use-case tests khi mở module |
| **P03** | Auth & Profile (Supabase, RLS) | IN_PROGRESS | Supabase publishable key PASS via `/auth/v1/settings`; hosted Auth Confirm email is OFF; migration RLS; auth repository/use cases | Chạy migration và RLS live |
| **P04** | Catalog & Listings CRUD | IN_PROGRESS | Listing domain/repository, home/detail/sell form, migration | Upload 1-5 ảnh và edit/my-listings cần hoàn thiện |
| **P05** | Offline-First (SQLite/IndexedDB, Sync) | IN_PROGRESS | SQLite native adapter, Dexie IndexedDB adapter, queue engine, conflict executor | Live airplane-mode/restart/device tests |
| **P06** | Favorites, Chat, Purchase Requests | IN_PROGRESS | repositories/use cases/UI; chat Realtime subscription; purchase RPC | Live Supabase RLS/realtime happy path |
| **P07** | AI Streaming Suggestion | IN_PROGRESS | Gemini key PASS at models endpoint; native Gemini SSE adapter; Edge Function; sell UI | Cấp generate/stream trả 404, cần kiểm tra quyền/model endpoint |
| **P08** | Admin, Polish, Performance (60fps) | IN_PROGRESS | MD3 system/light/dark, settings, admin route, performance benchmark | Device profiler và full accessibility pass |
| **P09** | Automated Tests, CI/CD Fastlane, Release | IN_PROGRESS | CI Android/iOS workflows, Fastfiles, Playwright/Maestro/performance tests | Browser/device install; signing secrets |

## CAP Criteria Verification

| ID | Criteria | Status | Evidence |
|---|---|---|---|
| **CAP-01** | Clean Architecture 3-layer | PASS | dependency-cruiser PASS; domain use-case tests PASS | Giữ gate arch/unit trong CI |
| **CAP-02** | Streaming LLM AI | IN_PROGRESS | Gemini key PASS; native Gemini SSE adapter; UI progressive preview | Live Gemini generate/stream trả 404; chưa PASS |
| **CAP-03** | Offline-First (SQLite/IndexedDB) | IN_PROGRESS | SQLite native adapter; IndexedDB/Dexie web adapter; mutation queue/sync/conflict | Chưa có airplane-mode evidence |
| **CAP-04** | MD3/HIG, Dark Mode, 60fps | IN_PROGRESS | Paper MD3, system/light/dark settings, responsive basic tabs, benchmark | Cần profiler trên thiết bị thực |
| **CAP-05** | Fastlane CI/CD (Signed APK/IPA) | BLOCKED_EXTERNAL | CI/Fastlane/GitHub workflows và artifact jobs | Cần keystore/Apple credentials |

## Task Checklist (P00)

- [x] Create `docs/IMPLEMENTATION_STATUS.md`
- [x] Initialize `package.json` with strict dependencies
- [x] Setup directory structure (src/domain, src/data, src/presentation, etc.)
- [x] Create `.env.example`
- [x] Configure `tsconfig.json` (strict)
- [x] Add project scripts (lint, typecheck, test, arch:check)
- [x] Initial `app.config.ts`
- [x] Create README.md & placeholder assets
- [x] Generate pnpm lockfile
- [x] Chạy và ghi PASS cho lint/typecheck/arch/unit

## Blockers & External Dependencies
- [x] Supabase Credentials (URL, Publishable Key) - PASS: `/auth/v1/settings` xác nhận key
- [x] AI LLM API Key - PASS: Gemini `/v1beta/models` xác nhận key; live generate/stream đang chờ quyền API (404)
- [ ] Apple Developer Credentials (for IPA) - BLOCKED_EXTERNAL
- [ ] Android Keystore (for signed APK) - BLOCKED_EXTERNAL

## Verification Evidence

| Command | Result | Evidence |
|---|---|---|
| `npx pnpm@9.15.9 install --prefer-offline` | PASS | `pnpm-lock.yaml` generated; dependencies installed |
| `npx pnpm@9.15.9 typecheck` | PASS | `tsc --noEmit` exit 0 |
| `npx pnpm@9.15.9 test:unit` | PASS | 2 files, 6 tests passed |
| `npx pnpm@9.15.9 arch:check` | PASS | 77 modules, 195 dependencies, no violations |
| `npx pnpm@9.15.9 lint` | PASS | 0 errors and 0 warnings after cleanup |
| `npx pnpm@9.15.9 web:build` | PASS | Latest signup feedback exported to `dist/`; preview signup route returns HTTP 200 |
| `npx pnpm@9.15.9 test:all` | PASS | 6 Vitest files, 14 tests passed |
| Supabase publishable credential | PASS | `/auth/v1/settings` returned success |
| Supabase email confirmation | PASS | Project Auth > Sign In / Providers shows Confirm email OFF; signup itself not tested to avoid creating an account |
| Supabase live web | PASS | rebuilt `dist/` served at `http://127.0.0.1:4173/`, HTTP 200 |
| Supabase live REST `profiles` | FAIL | HTTP 401; migration/database access remains to be verified |
| Signup browser route | PASS | `/auth/sign-up` returns HTTP 200 through SPA fallback; browser renders the form without missing-session errors |
| Signup endpoint connectivity | PASS | Auth preflight returned HTTP 200; invalid-password probe returned expected HTTP 422 (no account created) |
| Signup after disabling email confirmation | NOT RUN | Prior signup attempts hit Supabase rate limits; no user account was created during verification |
| Web Supabase config | PASS | Network trace exposed localhost fallback; direct `EXPO_PUBLIC_*` inlining now routes signup to cloud and receives expected email-validation HTTP 400 |
| Gemini API key | PASS | `/v1beta/models` returned available models |
| Gemini live generate/stream | FAIL | generate and stream endpoints returned 404 |
| Purchase-request migration `end if` syntax | PASS | corrected inline `raise exception` branches in `20231127000000_init_auth.sql` |

### Remaining external/toolchain blockers
- Supabase credentials are configured, but migration/RLS and auth CRUD still need live database testing.
- Gemini key is accepted for model discovery, but live generate/stream is blocked by provider 404/API permission.
- Android keystore and Apple credentials are required for signed release artifacts.
