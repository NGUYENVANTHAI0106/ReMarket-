# ReMarket Test Report

Report date: 2026-11-29

| Check | Status | Evidence |
|---|---|---|
| typecheck | PASS | 2026-11-28: `node_modules\\.bin\\tsc.cmd --noEmit` exit 0 after listing, favorites, navigation updates |
| lint | PASS | 2026-11-28: `node_modules\\.bin\\eslint.cmd "src/**/*.{ts,tsx}"`, 0 errors/warnings |
| arch:check | PASS | 2026-11-28: `node_modules\\.bin\\depcruise.cmd src --config .dependency-cruiser.js`; 104 modules/290 dependencies |
| test:all | PASS | 2026-11-28: `node_modules\\.bin\\vitest.cmd run`; latest: 15 files/41 tests, including moderation queue sorting, offline pending submission, revenue RPC mapping and use cases |
| web:build | PASS | 2026-11-28: `node_modules\\.bin\\expo.cmd export --platform web`; responsive UI exported to `dist/` |
| Stitch redesign integration | PASS (web) | 2026-11-29: shared MD3 theme, marketplace header, listing card and responsive home/detail/favorites/auth layouts built and exported; desktop 1440px and mobile iPhone 13 Playwright projects pass 6/6 |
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
| Expo iPhone startup timeout / SDK packages | BLOCKED_EXTERNAL | Aligned `expo-image`/`expo-image-picker` to SDK-recommended `~1.13.0`/`~15.1.0`; `expo install --check`, typecheck, lint, arch, all 41 tests and web export pass. Tunnel helper is installed and `start:tunnel` configured, but this network's ngrok connection timed out. Physical iPhone run needs LAN access (same Wi-Fi, allow Node/Metro through Windows Firewall) or a network that permits ngrok, then scan the fresh Expo QR |

## Design refinement (2026-11-29)

- Vitest ran outside the managed sandbox after esbuild was denied access to the configuration. All 41 tests across 15 files passed.
- All eight Playwright desktop/mobile cases reported success for guest catalog, invalid price range and reset, sign-in deep link, and contextual tab visibility. The run preceded the final chat-only UI change.
- After the final chat change, lint, typecheck, architecture check (115 modules, 345 dependencies), and web build exited successfully. Lint still reports one existing SQLite adapter warning.
- The catalog browser checks cover filter controls. Combined Supabase query results, authenticated favorites and purchase requests, native layout, and Realtime message behavior still require live acceptance.

## Fix đăng tin, doanh thu và AI (2026-11-29)

- PASS: lint (one existing SQLite warning), typecheck, architecture check, 42 Vitest tests, and Expo web export. The revenue regression test covers the missing-RPC response. The web export scan found no configured AI credential.
- Live provider probe: Gemini returned HTTP 200 with 12 SSE records. Hosted Edge Function remained HTTP 404, so authenticated app streaming was not verified.
- Hosted revenue RPC returned HTTP 404/PGRST202. The listing screenshot shows the hosted status constraint rejects the pending moderation status. CLI reported AccessTokenRequiredError, so the migration and Edge deployment were not applied. Native and authenticated production acceptance remain pending.

### Hosted moderation/revenue migration retry (2026-11-29)

P04/P06 hosted schema verification passed. The SQL Editor attempt rolled back because the existing purchase request transition trigger rejected the historical price update. The corrected migration was applied directly to production in one transaction. Read-only verification confirmed that pending is allowed, the transition trigger is enabled, one finalized order has a price, none lack a price, and only the authenticated application role can execute the revenue RPC among the two application roles checked. Authenticated browser flows and migration history reconciliation remain pending.
Local checks passed: lint (one existing SQLite warning), typecheck and 42 Vitest tests.

### Hosted AI deployment (2026-11-29)

Deployed ai-listing-suggestion to ReMarket production. Confirmed OPTIONS HTTP 204 and POST without a session HTTP 401 from the handler. Set AI_MODEL and AI_PROVIDER_BASE_URL remotely. P07 remains BLOCKED_EXTERNAL until a replacement AI_API_KEY is saved in Edge Function Secrets and the signed-in app stream is verified.

### Hosted AI smoke test (2026-11-29)

Supabase lists all three AI secrets by name. Demo seller sign-in returned HTTP 200. The authenticated production Edge Function returned HTTP 200 with four SSE delta events using the configured Gemini provider. Two SSE client unit tests passed. This verifies the hosted API stream; browser rendering, cancellation and native acceptance were not exercised.

### Admin and purchase-request action rendering (2026-11-29)

P08: replaced Fragment children of Paper Card.Actions with direct conditional Buttons on /admin and /requests. Chromium at localhost:8081 used real admin sign-in and a pending-listing fixture to verify the approval button opens its confirmation dialog without a Fragment console error. No moderation write was made. Lint (one pre-existing warning), typecheck and 42 Vitest tests passed. The two route files already contained working-tree edits, so no mixed commit was created.

### AI product-photo description (2026-11-29)

P07: authenticated Gemini streaming accepts the first newly selected JPEG, PNG or WebP photo (up to 5 MB), with optional text. The listing editor previews an editable description and applies it only when requested. The model is instructed to describe visible condition and disclose details that require inspection. Production HTTP checks identified a laptop and phone from image-only requests. At localhost:8081, Chromium authenticated as the demo seller, uploaded the laptop photo without entering a title, received seven SSE deltas, and applied the Vietnamese suggestion to the description. Lint, typecheck, architecture, 42 Vitest tests, targeted image payload test and Deno check passed. Existing stored photos require adding a new photo to analyze; native image streaming was not exercised.

### Cloudflare icon-font export (2026-11-29)

P09: the first Pages deployment returned the HTML fallback for the MaterialCommunityIcons font. The web export now places referenced fonts under dist/fonts and updates the bundle paths. pnpm web:build passed and Chromium loaded the local exported TrueType font as material-community. The replacement artifact awaits a new deployment on the existing Pages project.
