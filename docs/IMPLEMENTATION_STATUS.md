# ReMarket Implementation Status

**Current Phase:** P01/P03-P08 implementation increment complete; external/live acceptance remains
**Overall Progress (audit 2026-11-28):** Ước tính code/tính năng nội bộ ~78%; xác minh hạ tầng phát hành bên ngoài ~35%; tổng thể ~58%. Đây là ước tính theo acceptance gates, không phải coverage tự động. Không phase/capstone nào được suy ra PASS chỉ từ việc có file code.

## Phase Tracking

| Phase | Description | Status | Evidence | Next Action |
|---|---|---|---|---|
| **P00** | Environment check, scaffolding, dependencies, scripts | PASS | package.json, pnpm-lock.yaml, src/*, configs | Giữ các quality gates trong CI |
| **P01** | Foundation (Expo, Router, Paper MD3, Supabase init) | IN_PROGRESS | Expo Router, Paper MD3, Supabase config; Expo SDK package check PASS after aligning image modules; Metro LAN responds HTTP 200; web E2E desktop/mobile 6/6 PASS | Quét URL Metro mới trên iPhone và xác minh runtime thật; ngrok timeout trên network hiện tại |
| **P02** | Clean Architecture scaffold + DI | PASS | Domain/Data/Presentation, latest dependency-cruiser PASS (111 modules/314 dependencies), unit tests | Tiếp tục thêm use-case tests khi mở module |
| **P03** | Auth & Profile (Supabase, RLS) | IN_PROGRESS | Profile đọc display name/email/role/phone RPC, có edit/avatar upload; seed token fields đặt `''`. Live demo login trước đó vẫn HTTP 500; migration mới chưa deploy | Chạy migration/seed trên project; xác minh login, role, phone RPC, avatar upload và RLS |
| **P04** | Catalog & Listings CRUD | IN_PROGRESS | Luồng tạo tin theo thứ tự insert draft → upload Blob → gắn `listing_images`; tin gửi duyệt chuyển `pending`; ảnh listMine/admin sắp theo position, URL qua signed/external resolver | Chạy migration và live-test tạo/sửa/duyệt tin với seller/admin; hosted RLS/Storage chưa xác minh |
| **P05** | Offline-First (SQLite/IndexedDB, Sync) | IN_PROGRESS | Offline draft dùng UUID ổn định; queue lưu metadata/base64 ảnh và idempotency key; executor upsert ảnh theo key, có unit test | Chạy airplane-mode, restart, reconnect trên Android/iOS và browser; xác nhận upload sau restart |
| **P06** | Favorites, Chat, Purchase Requests | IN_PROGRESS | Accept request qua transaction chuyển listing sang sold, lưu sale price snapshot và từ chối yêu cầu cạnh tranh; RPC doanh thu seller cho accepted/completed; unit tests PASS | Deploy migration, chạy PgTAP/RLS và live-test sale/revenue khi Auth hoạt động |
| **P07** | AI Streaming Suggestion | IN_PROGRESS | Gemini direct stream trước đó trả HTTP 200; Edge Function source xử lý CORS OPTIONS và mọi response | Hosted Edge endpoint trước đó trả 404; deploy function/secrets, xác minh authenticated browser stream |
| **P08** | Admin, Polish, Performance (60fps) | IN_PROGRESS | Admin queue pending-first với ảnh, giá, trạng thái, duyệt/từ chối; my-listings horizontal thumbnails/status; revenue card Profile/My Listings | Kiểm tra visual/accessibility trên native, đo profiler thiết bị; deploy/live-test admin |
| **P09** | Automated Tests, CI/CD Fastlane, Release | IN_PROGRESS | Local typecheck/lint/arch PASS (111 modules/314 dependencies); Vitest 15 files/41 tests PASS; web export PASS; Playwright desktop/mobile 6/6 PASS | Chạy RLS/mobile E2E trên môi trường phù hợp; chưa có signed APK/AAB/IPA hoặc artifact verification |

## Stitch UI/UX redesign integration

The supplied `stitch_full_ui_ux_redesign_system.zip` was extracted into the workspace under `.stitch-reference/` for visual review. It contains 9 mobile/desktop product screenshots, 9 matching HTML references, and `remarket_system/DESIGN.md`.

| Stitch screen | ReMarket route | Integration status | Evidence |
|---|---|---|---|
| Khám phá / Trang chủ | `/` and `/(tabs)/home` | PASS (implemented) | Shared header, hero search, backed category chips, price/condition/sort filters and pagination, responsive 2/3/4-column listing grid |
| Chi tiết sản phẩm iPhone 13 | `/listing/[id]` | PASS (implemented) | Shared header, gallery, seller/details, favorite/chat/purchase actions |
| Đăng tin mới | `/(tabs)/sell` and `/listing/create` | PASS (implemented) | Shared header and existing ListingEditor, preserving AI draft, upload, offline queue behavior |
| Quản lý tin đăng của tôi | `/my-listings` | IN_PROGRESS | Fixed content wrapper, added status filters and posting CTA; inventory table and authenticated verification pending |
| Danh sách yêu thích | `/(tabs)/favorites` | PASS (implemented) | Shared header and responsive ListingCard grid with removal from saved items |
| Đăng ký tài khoản | `/auth/sign-up` | PASS (implemented) | Desktop split-brand panel, responsive form, retained sign-up validation |
| Đơn mua & yêu cầu mua hàng | `/requests` | IN_PROGRESS | Buyer/seller tabs, Vietnamese status labels, retry and outlined cards; authenticated verification pending |
| Tin nhắn | `/(tabs)/messages` and `/chat/[id]` | IN_PROGRESS | Chat panel, sender-specific bubbles, retry and send feedback, message deduplication; desktop conversation sidebar pending |
| Hồ sơ/cài đặt tài khoản | `/(tabs)/profile` and `/settings` | IN_PROGRESS | Shared header and profile max-width layout; settings visual polish pending |

Implemented shared design tokens:
- Primary `#4F46E5`, secondary `#006C49`, canvas `#F8FAFC`, surface `#FFFFFF`, neutral outline `#E2E8F0`
- Responsive breakpoints for mobile, tablet, and desktop
- Desktop header/navigation; mobile bottom navigation
- MD3 light/dark theme overrides
- Shared `MarketplaceHeader` and `ListingCard` components

## Design refinement checkpoint (2026-11-29)

- P04/P06/P08 remain IN_PROGRESS. Catalog filters and pagination use existing domain use cases. Listing cards use actual images and favorite mutations. Inventory and purchase requests now have working filters. Chat merges history, send acknowledgments and Realtime events by message ID.
- The Stitch HTML includes example escrow, delivery guarantees, price alerts and demo metrics. Those features and claims are outside the MVP defined in PROJECT_SPEC.md.
- Continue with the desktop inventory table and chat sidebar, then the listing editor, profile/settings and remaining screen-level visual comparisons. Verify those screens on desktop, mobile web and native with authenticated sessions. Hosted Auth and Edge availability still require live verification per the existing blockers.
- No commit for this increment. The edited app files already contained local changes before refinement and should be reviewed with those changes in mind.

## CAP Criteria Verification

| ID | Criteria | Status | Evidence |
|---|---|---|---|
| **CAP-01** | Clean Architecture 3-layer | PASS | dependency-cruiser PASS (111 modules/314 dependencies); domain use-case tests PASS | Giữ gate arch/unit trong CI |
| **CAP-02** | Streaming LLM AI | IN_PROGRESS | Provider direct stream PASS; Edge source có CORS, nhưng hosted endpoint trước đó HTTP 404 | Deploy Edge Function, set server-side secrets; xác minh authenticated stream UI |
| **CAP-03** | Offline-First (SQLite/IndexedDB) | IN_PROGRESS | Adapters, stable UUID/idempotency, ảnh base64 trong queue và executor test PASS | Thực hiện T-011/T-012/T-020 trên thiết bị/browser, kể cả restart/reconnect |
| **CAP-04** | MD3/HIG, Dark Mode, 60fps | IN_PROGRESS | Paper MD3; light/dark/system preference cập nhật ngay, lưu AsyncStorage | Thiết bị/profile build, frame-time/dropped-frame report và accessibility |
| **CAP-05** | Fastlane CI/CD (Signed APK/IPA) | BLOCKED_EXTERNAL | Local debug JKS không phải signing key phát hành; workflow/Fastlane yêu cầu signing secrets | Cần production Android keystore + Android runner; Apple signing cần credentials riêng |

## Audit findings (2026-11-28)

- Guest navigation: `/` hiện mở catalog công khai; favorites/messages/sell và thao tác favorite/chat/purchase yêu cầu đăng nhập. Web E2E guest catalog PASS.
- Auth: ba display-name profiles demo đã có trong DB, nhưng password sign-in báo HTTP 500 ở Supabase Auth; chưa thể xác nhận user identities/roles hay authenticated routes.
- Profile: thông tin hiển thị lấy từ Auth/profile/role/phone RPC; cho phép sửa tên/số điện thoại/avatar. Chưa live-test do Auth lỗi.
- Offline: queue lưu ảnh base64, UUID listing ổn định, key áp dụng cho retries và đường dẫn ảnh; unit test xác nhận upload/upsert idempotent. Device/browser airplane/restart acceptance vẫn chưa chạy.
- Purchase requests: migration mới chặn seller update accepted trực tiếp, RPC nhận bán khóa listing/request, snapshot `sale_price`, đổi listing sang sold và reject các request pending khác; RPC doanh thu cộng accepted/completed. Chưa deploy/chạy RLS tests.
- Admin: client guard, pending-first queue, thumbnails, approve/reject actions và server-checked RPC/audit đã triển khai; migration cho phép admin đọc ảnh pending. Cần deploy migration và live-test.
- AI: function source xử lý OPTIONS và gắn CORS cho error/SSE; endpoint hosted trước đó 404 nên cần deploy rồi kiểm tra browser stream.
- CI/release: CI workflow chưa chạy Playwright/RLS; performance benchmark là map dữ liệu trong Node, không phải profiler UI/native.
- Sell/FORBIDDEN: nguyên nhân `FORBIDDEN_IMAGE_PATH` là `createDraft()` coi URI `data:` trên Web là remote path và gọi `saveImages()` trước upload. Đã đổi thứ tự thành insert draft → upload → attach rows; path dùng chung `${user.id}/${listing.id}/${timestamp}-${index}.${ext}` và validator dùng chung owner/listing prefix. Upload/attach errors giữ mã/thông điệp gốc và path thực tế. Storage RLS giới hạn folder owner, `listing_images` RLS xác thực listing seller. Migration chưa xác minh trên hosted project; authenticated upload vẫn cần live test.
- Sell image preview: mỗi lần chọn ảnh mới có key tuần tự riêng, độc lập với URI/base64; ảnh có cùng URI vẫn render và có thể xóa riêng, tránh React duplicate-key overlay.
- Favorites/chat/navigation: detail kiểm tra favorite khi mở, cập nhật toggle ngay lập tức, hiển thị seller/actions theo owner; danh sách favorites có thumbnail/link. Root bottom bar áp dụng cho route stack và ẩn ở auth. Migration `20261128123700_listing_access_and_chat_realtime.sql` cấp grants Storage, tái tạo policy thư mục ảnh owner, siết tạo conversation và add `messages` vào Realtime publication.
- AI fallback: client tiếp tục gọi Edge Function streaming; không gọi Gemini trực tiếp từ browser vì sẽ đưa `AI_API_KEY` vào bundle. Function 404/secret chưa deploy vẫn là `BLOCKED_EXTERNAL`; Edge Function đã có Gemini provider adapter server-side.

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
- [x] AI LLM API Key - PASS: direct Gemini stream từ `.env` HTTP 200; Supabase Edge Function hiện chưa khả dụng (HTTP 404)
- [ ] Apple Developer Credentials (for IPA) - BLOCKED_EXTERNAL
- [ ] Production Android signing key/secrets (for signed APK/AAB) - BLOCKED_EXTERNAL; local debug JKS exists but is not for release

## Verification Evidence

| Command | Result | Evidence |
|---|---|---|
| `npx pnpm@9.15.9 install --prefer-offline` | PASS | `pnpm-lock.yaml` generated; dependencies installed |
| `typecheck` | PASS | `.\node_modules\.bin\tsc.cmd --noEmit` exit 0 |
| `lint` | PASS | `.\node_modules\.bin\eslint.cmd "src/**/*.{ts,tsx}"`; 0 errors/warnings |
| `arch:check` | PASS | `.\node_modules\.bin\depcruise.cmd src --config .dependency-cruiser.js`; 101 modules/279 dependencies |
| `test:all` | PASS | `.\node_modules\.bin\vitest.cmd run`; 12 files/28 tests |
| `web:build` | PASS | `.\node_modules\.bin\expo.cmd export --platform web`; updated `dist/` produced |
| Listing/favorites/navigation change (2026-11-28) | PASS | Typecheck, lint, arch:check (105 modules/292 dependencies), 13 Vitest files/34 tests and web export passed using local `.cmd` binaries; `pnpm` executable is not on PATH |
| Sell image diagnostics and favorites responsive grid (2026-11-28) | PASS | `CreateListingUseCase` validates 1–5 images; `getUser()` guard, owner-prefixed Storage path, normalized Blob content type, raw Supabase error details; Favorites 1/2/3 columns at 640/1024 px; final typecheck/lint/test:all/web:build PASS |
| Remove RLS-sensitive sell preflight (2026-11-28) | PASS | Removed redundant `SELECT listings` before Storage upload that could return no row under RLS and synthesize `FORBIDDEN`; retained authenticated owner-folder Storage RLS and listing_images RLS enforcement; distinct local prefix-mismatch error; typecheck/lint/arch PASS, Vitest 13 files/34 tests PASS, web export PASS |
| Fix duplicate image preview keys (2026-11-28) | PASS | `ListingEditor` assigns unique sequential keys to newly picked files and index-qualified keys to stored images; typecheck/lint/arch PASS, Vitest 13 files/34 tests PASS, web export PASS |
| Fix `FORBIDDEN_IMAGE_PATH` on Web sell (2026-11-28) | PASS | Root cause: `data:` image URI incorrectly treated as remote and attached during draft creation. Draft now creates listing first; upload uses owner/listing/timestamp-index path; `update()` attaches uploaded paths afterward. Repository test verifies full create→upload→attach ordering and error diagnostics include Supabase message plus storagePath. Typecheck/lint/arch PASS, Vitest 13 files/36 tests PASS, web export PASS |
| Pending moderation, listing thumbnails, and seller revenue (2026-11-28) | PASS (local) | Added migration for pending status/admin approve-reject, guarded status transitions, atomic accepted sale with competing-request rejection and price snapshot, seller revenue RPC, and admin image RLS; UI lists pending first and adds seller image/status/revenue cards. Local typecheck/lint/arch PASS (111 modules/314 dependencies), Vitest 15 files/41 tests PASS, web export PASS. SQL migration/PgTAP not run against hosted DB |
| Expo iPhone Metro timeout / compatible modules (2026-11-28) | IN_PROGRESS | Updated `expo-image`/`expo-image-picker` to Expo CLI recommended versions; `expo install --check` PASS. Added `start:tunnel` and README instructions. Metro LAN responds `/status` HTTP 200 at `192.168.2.120:8081`; tunnel failed because ngrok timed out, so actual iPhone launch remains unverified |
| New Supabase listing/chat migration | IN_PROGRESS | Migration added with explicit grants, participant/listing checks, and Realtime publication membership; not applied because Supabase CLI/DB access is unavailable |
| `test:web:e2e` | PASS | `.\node_modules\.bin\playwright.cmd test --workers=1`; 6 desktop/mobile guest catalog, sign-in deep-link and persistent-tab checks |
| Supabase publishable credential | PASS | `/auth/v1/settings` returned success |
| Supabase email confirmation | PASS | Project Auth > Sign In / Providers shows Confirm email OFF; signup itself not tested to avoid creating an account |
| Supabase live web | PASS | rebuilt `dist/` served at `http://127.0.0.1:4173/`, HTTP 200 |
| Supabase live REST (2026-11-28) | PASS | `profiles` HTTP 200/6 rows; `categories` HTTP 200/5 rows; `listings` HTTP 200/12 rows do RLS chỉ public `published`; grants hoạt động, không còn 401 |
| Supabase demo listings/images | PASS | 12 deterministic seeded `published` IDs được nhìn thấy; mỗi tin có một ảnh HTTPS Unsplash. Tổng 15 và trạng thái `draft`/`sold` chưa kiểm tra được bằng seller vì login lỗi |
| Supabase sample profiles | PASS | Các display name admin/seller/buyer trong seed hiện có ở `profiles`; không chứng minh auth credentials/roles hoạt động |
| Supabase demo seller login | FAIL | POST `/auth/v1/token?grant_type=password` cho `seller@remarket.test` / password seed trả HTTP 500 `Database error querying schema`; không có access token |
| Supabase Edge AI endpoint | FAIL | POST unauthenticated `/functions/v1/ai-listing-suggestion` trả HTTP 404; function chưa được deploy ở project đang cấu hình hoặc chưa khả dụng |
| Signup browser route | PASS | `/auth/sign-up` returns HTTP 200 through SPA fallback; browser renders the form without missing-session errors |
| Signup endpoint connectivity | PASS | Auth preflight returned HTTP 200; invalid-password probe returned expected HTTP 422 (no account created) |
| Signup after disabling email confirmation | BLOCKED_EXTERNAL | Prior signup attempts hit Supabase rate limits; no user account was created during verification |
| Web Supabase config | PASS | Network trace exposed localhost fallback; direct `EXPO_PUBLIC_*` inlining now routes signup to cloud and receives expected email-validation HTTP 400 |
| AI key web bundle check | PASS | Fixed-string scan verified local `AI_API_KEY` is absent from `dist/`; the key itself was not printed |
| Gemini API key/model discovery | PASS | GET `/v1beta/models` với key local thành công; model list bao gồm `gemini-3.5-flash-lite` và `generateContent` |
| Gemini local environment | PASS | `.env` đặt `AI_MODEL=gemini-3.5-flash-lite`, `AI_PROVIDER_BASE_URL=https://generativelanguage.googleapis.com/v1beta`; không in/commit API key |
| Gemini live native streaming (2026-11-28) | PASS | Dùng model/key từ `.env`; trả HTTP 200 `text/event-stream`, 1 SSE delta/2 ký tự (nội dung không ghi log) |
| Gemini native SSE generation | FAIL | `gemini-2.5-flash:streamGenerateContent?alt=sse` trả HTTP 404: model không còn available cho new users |
| Gemini OpenAI-compatible SSE | FAIL | `/v1beta/openai/chat/completions` với `gemini-2.5-flash` trả HTTP 404 |
| Gemini alternate-model probes | BLOCKED_EXTERNAL | `gemini-flash-latest`, `gemini-3.5-flash`, `gemini-3.8-flash` trả HTTP 503; `gemini-2.5-flash` và `gemini-2.5-flash-lite` trả 404 không available; 3.5 Flash Lite là model duy nhất đã thử cho kết quả HTTP 200 stream |
| Listing management use cases | PASS | `test:all`: upload MIME/size validation, publish image count, edit validation, hide/sold delegation, image URL resolution and allowlist |
| Guest catalog UI | PASS | root route renders home catalog; Playwright desktop/mobile guest search assertion passes |
| Profile and appearance UI | PASS | profile reads auth/profile/role/phone RPC, edits name/phone/avatar; theme provider updates light/dark/system immediately; typecheck/build PASS |
| Admin moderation code | PASS | admin role guard and RPC caller support hide/publish/soft-delete; RPC writes audit_logs. Server migration deployment/live authorization not verified |
| Purchase-request transition code | PASS | new migration adds insert validation and participant/state transition trigger; buyer/seller actions mapped to permitted transitions. SQL test suite not run |
| Offline image retry code | PASS | offline listing UUID and stable mutation key; picker base64 persisted in SQLite/IndexedDB queue and image object/row upserts use deterministic key; executor unit test PASS |
| Edge Function CORS code | PASS | source handles OPTIONS and adds CORS to validation/auth/provider/SSE responses; hosted function still unavailable |
| Android local debug keystore | PASS | `fastlane/keystores/remarket-debug.jks` tạo thành công; `keytool` xác nhận `PrivateKeyEntry`; file bị `.gitignore` bỏ qua |
| New Supabase grants/storage migration | PASS | Live public REST `profiles`, `categories`, `listings` trả HTTP 200; Storage policy/upload chưa được kiểm chứng |
| Supabase migration deployment | IN_PROGRESS | REST grants có hiệu lực; không thể xác định migration history hay chạy SQL tests do thiếu Supabase CLI/project DB connection |
| Supabase RLS SQL tests | BLOCKED_EXTERNAL | PgTAP checks phone grants, request guards and admin RPC privileges; Supabase CLI/project DB connection unavailable |
| Supabase demo seed | IN_PROGRESS | Profile mẫu và 12 tin published/ảnh xác nhận được; seller login HTTP 500 nên chưa xác nhận 2 draft, 1 sold, favorites/chat/requests hay tổng 15 qua auth |
| Demo image URL probes | PASS | 15/15 Unsplash demo image URLs trả HTTP 200 |
| Purchase-request migration deployment | BLOCKED_EXTERNAL | New migration `20261127170000_purchase_request_admin_security.sql` exists locally; must apply to the Supabase project before any hosted claim |

### Remaining external/toolchain blockers
- Public Supabase REST grants now work, but sample seller login fails HTTP 500 `Database error querying schema`; fix/inspect Supabase Auth SQL state before marking seed accounts or authenticated feature flows PASS.
- Apply `supabase/migrations/20261127170000_purchase_request_admin_security.sql` and rerun `supabase/seed.sql`; the token-field fix and request/admin protections are only local until applied.
- Edge Function endpoint returns HTTP 404. Deploy `ai-listing-suggestion` and configure server-side `AI_PROVIDER_BASE_URL`, `AI_MODEL`, `AI_API_KEY`; native Gemini provider direct stream alone is not CAP-02 acceptance.
- Need authenticated live RLS, Storage upload, favorites, chat, and purchase-request tests after Auth is fixed.
- Need Android/iOS device or emulator for native smoke/offline tests and device profiler. Local debug JKS is not a release key; signed Android needs production secrets, and iOS needs Apple Developer credentials.

## Sửa bố cục, đăng tin, doanh thu và AI (2026-11-29)

| Phase | Status | Evidence | Next action |
|---|---|---|---|
| P04 | BLOCKED_EXTERNAL | Hosted listing submission rejected the pending status against listings_status_check. The editor now reuses the saved draft and attached images for retries and supports submitting an existing draft. | Apply the pending moderation migration to hosted Supabase and verify authenticated submission. |
| P06 | BLOCKED_EXTERNAL | Hosted revenue RPC returned HTTP 404 PGRST202. Revenue is an authenticated aggregate of purchase_requests.sale_price and does not require a separate table. | Apply the migration and verify totals from accepted and completed sales for the seller. |
| P07 | BLOCKED_EXTERNAL | Direct provider SSE returned HTTP 200 with 12 SSE records. Hosted Edge preflight returned HTTP 404. The CLI returned AccessTokenRequiredError. | Authenticate the CLI, deploy ai-listing-suggestion, configure the three AI secrets server-side and verify the signed-in UI stream. |
| P08 | IN_PROGRESS | Favorite cards retain grid sizing with one item, seller listing rows use desktop columns, and listing editor uses a narrower form. | Verify native layouts and signed-in web cases. |

Migration: supabase/migrations/20261128153000_pending_moderation_and_sales_revenue.sql. It adds the pending status, captures sale_price and creates get_seller_revenue(). Review the hosted migration history before applying missing migrations. The AI provider credential is separate from Supabase deployment authentication.

### Hosted moderation/revenue migration retry (2026-11-29)

P04/P06 hosted schema verification passed. The SQL Editor attempt rolled back because the existing purchase request transition trigger rejected the historical price update. The corrected migration was applied directly to production in one transaction. Read-only verification confirmed that pending is allowed, the transition trigger is enabled, one finalized order has a price, none lack a price, and only the authenticated application role can execute the revenue RPC among the two application roles checked. Authenticated browser flows and migration history reconciliation remain pending.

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
