# ReMarket Implementation Status

**Current Phase:** P01/P03-P08 implementation increment complete; external/live acceptance remains
**Overall Progress (audit 2026-11-28):** Ước tính code/tính năng nội bộ ~78%; xác minh hạ tầng phát hành bên ngoài ~35%; tổng thể ~58%. Đây là ước tính theo acceptance gates, không phải coverage tự động. Không phase/capstone nào được suy ra PASS chỉ từ việc có file code.

## Phase Tracking

| Phase | Description | Status | Evidence | Next Action |
|---|---|---|---|---|
| **P00** | Environment check, scaffolding, dependencies, scripts | PASS | package.json, pnpm-lock.yaml, src/*, configs | Giữ các quality gates trong CI |
| **P01** | Foundation (Expo, Router, Paper MD3, Supabase init) | IN_PROGRESS | Expo Router, Paper MD3, Supabase config; guest `/` mở catalog; web E2E desktop/mobile 6/6 PASS | Chưa có Android/iOS runtime smoke hoặc public listing test trên thiết bị |
| **P02** | Clean Architecture scaffold + DI | PASS | Domain/Data/Presentation, latest dependency-cruiser PASS (111 modules/314 dependencies), unit tests | Tiếp tục thêm use-case tests khi mở module |
| **P03** | Auth & Profile (Supabase, RLS) | IN_PROGRESS | Profile đọc display name/email/role/phone RPC, có edit/avatar upload; seed token fields đặt `''`. Live demo login trước đó vẫn HTTP 500; migration mới chưa deploy | Chạy migration/seed trên project; xác minh login, role, phone RPC, avatar upload và RLS |
| **P04** | Catalog & Listings CRUD | IN_PROGRESS | Luồng tạo tin theo thứ tự insert draft → upload Blob → gắn `listing_images`; tin gửi duyệt chuyển `pending`; ảnh listMine/admin sắp theo position, URL qua signed/external resolver | Chạy migration và live-test tạo/sửa/duyệt tin với seller/admin; hosted RLS/Storage chưa xác minh |
| **P05** | Offline-First (SQLite/IndexedDB, Sync) | IN_PROGRESS | Offline draft dùng UUID ổn định; queue lưu metadata/base64 ảnh và idempotency key; executor upsert ảnh theo key, có unit test | Chạy airplane-mode, restart, reconnect trên Android/iOS và browser; xác nhận upload sau restart |
| **P06** | Favorites, Chat, Purchase Requests | IN_PROGRESS | Accept request qua transaction chuyển listing sang sold, lưu sale price snapshot và từ chối yêu cầu cạnh tranh; RPC doanh thu seller cho accepted/completed; unit tests PASS | Deploy migration, chạy PgTAP/RLS và live-test sale/revenue khi Auth hoạt động |
| **P07** | AI Streaming Suggestion | IN_PROGRESS | Gemini direct stream trước đó trả HTTP 200; Edge Function source xử lý CORS OPTIONS và mọi response | Hosted Edge endpoint trước đó trả 404; deploy function/secrets, xác minh authenticated browser stream |
| **P08** | Admin, Polish, Performance (60fps) | IN_PROGRESS | Admin queue pending-first với ảnh, giá, trạng thái, duyệt/từ chối; my-listings horizontal thumbnails/status; revenue card Profile/My Listings | Kiểm tra visual/accessibility trên native, đo profiler thiết bị; deploy/live-test admin |
| **P09** | Automated Tests, CI/CD Fastlane, Release | IN_PROGRESS | Local typecheck/lint/arch PASS (111 modules/314 dependencies); Vitest 15 files/41 tests PASS; web export PASS; Playwright desktop/mobile 6/6 PASS | Chạy RLS/mobile E2E trên môi trường phù hợp; chưa có signed APK/AAB/IPA hoặc artifact verification |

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
