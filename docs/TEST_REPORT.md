# ReMarket Test Report

Report date: 2026-11-28

| Check | Status | Evidence |
|---|---|---|
| typecheck | PASS | 2026-11-28: `node_modules\\.bin\\tsc.cmd --noEmit` exit 0 after listing, favorites, navigation updates |
| lint | PASS | 2026-11-28: `node_modules\\.bin\\eslint.cmd "src/**/*.{ts,tsx}"`, 0 errors/warnings |
| arch:check | PASS | 2026-11-28: `node_modules\\.bin\\depcruise.cmd src --config .dependency-cruiser.js`; 104 modules/290 dependencies |
| test:all | PASS | 2026-11-28: `node_modules\\.bin\\vitest.cmd run`; latest: 15 files/41 tests, including moderation queue sorting, offline pending submission, revenue RPC mapping and use cases |
| web:build | PASS | 2026-11-28: `node_modules\\.bin\\expo.cmd export --platform web`; responsive UI exported to `dist/` |
| Sell image upload diagnostics / Favorites grid | PASS | 2026-11-28: final typecheck/lint/arch:check (105 modules/292 dependencies)/test:all (13 files/34 tests)/web export passed after Blob MIME normalization, Supabase error detail rendering and responsive 4:3 listing grid changes |
| Web sell `FORBIDDEN_IMAGE_PATH` fix | PASS | 2026-11-28: typecheck/lint/arch:check (105 modules/292 dependencies)/test:all (13 files/36 tests)/web export; test confirms draft insert precedes upload, upload path uses `${user.id}/${listing.id}/${timestamp}-${index}.${ext}`, then listing_images insert; failures surface original Supabase error and storagePath |
| Pending listing moderation, seller listing images, and revenue | PASS (local) | 2026-11-28: typecheck/lint/arch:check (111 modules/314 dependencies)/test:all (15 files/41 tests)/web export; added pending-first admin moderation UI, signed primary image thumbnails, `sale_price` snapshot and seller revenue RPC/UI. Migration and 28 PgTAP assertions remain unrun without Supabase CLI/database access |
| web:e2e | PASS | 2026-11-28: `node_modules\\.bin\\playwright.cmd test --workers=1`; 6 desktop/mobile guest catalog, auth deep-link and persistent-tab checks |
| AI key bundle scan | PASS | Fixed-string scan verified `.env` AI key is absent from `dist/`; key value was not emitted |
| mobile:e2e | BLOCKED_EXTERNAL | Maestro flow exists but no emulator/device was available for execution |
| Supabase REST grants | PASS | 2026-11-28: `profiles` HTTP 200/6 rows, `categories` HTTP 200/5 rows and `listings` HTTP 200/12 public rows; previous 401 no longer reproduces |
| Seed public listing rows | PASS | 12 deterministic published IDs visible, with 12 nested demo image URLs; RLS hides non-published rows from anonymous reads |
| Seed total/status/category | IN_PROGRESS | Seller login fails; cannot verify all 15, drafts/sold, or authenticated relations through owner-scoped query |
| Demo seller sign-in | FAIL | Auth password grant returned HTTP 500 `Database error querying schema`; no access token was returned |
| Supabase migration history / RLS SQL tests | BLOCKED_EXTERNAL | REST grants work; Supabase CLI and `psql` are unavailable, so migration history and pgTAP cannot be checked here |
| Demo image URLs | PASS | All 15 Unsplash image URLs returned HTTP 200 during HEAD checks |
| Supabase Storage live upload | BLOCKED_EXTERNAL | Requires authenticated session; demo sign-in currently fails |
| Gemini direct streaming | PASS | 2026-11-28: configured model returned HTTP 200 `text/event-stream`, one delta/2 characters; generated content was not logged |
| Supabase Edge AI endpoint | FAIL | Unauthenticated function request returned HTTP 404; deploy function before authenticated stream test |
| Admin moderation flow | IN_PROGRESS | Client role guard and hide/publish/soft-delete RPC with audit logging implemented; migration not applied/live-tested |
| Guest catalog navigation | PASS | Root route displays guest search/catalog; Playwright desktop/mobile tests pass |
| Profile editing and avatar | IN_PROGRESS | Profile/email/phone/role display, name/phone/avatar update and theme menu implemented; authenticated Storage live test pending |
| Sync behavior audit | IN_PROGRESS | Stable listing UUID/idempotency key and offline base64 image upload/reconciliation have unit coverage; device/browser airplane/restart tests not run |
| Purchase request authorization | IN_PROGRESS | New local migration validates inserts and seller/buyer status transitions; Supabase RLS tests not run/deployed |
| Edge Function browser CORS | IN_PROGRESS | Source handles OPTIONS and adds CORS to responses; endpoint remains undeployed/404, so browser stream is not validated |
| Android local keystore | PASS | JKS PrivateKeyEntry verified with `keytool`; ignored by Git; development-only |
| Signed Android/iOS artifacts | BLOCKED_EXTERNAL | Production Android signing secrets/runner and Apple credentials not available |
| Supabase listing/chat migration + PgTAP | IN_PROGRESS | `20261128123700_listing_access_and_chat_realtime.sql` and six related RLS assertions added locally; no Supabase CLI/database connection available to apply/run |
| Package script launcher | BLOCKED_EXTERNAL | `pnpm` is not on PATH; equivalent local `node_modules\\.bin\\*.cmd` quality binaries ran successfully |
| AI Edge Function fallback | BLOCKED_EXTERNAL | Browser-to-Gemini fallback intentionally omitted to keep `AI_API_KEY` server-side; deploy the authenticated Edge Function and configure server secrets |
