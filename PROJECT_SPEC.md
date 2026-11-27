# REMARKET — ĐẶC TẢ KỸ THUẬT & KẾ HOẠCH TRIỂN KHAI CAPSTONE

**Phiên bản:** 1.0 — 18/11/2026  
**Ngôn ngữ:** Tiếng Việt; mã nguồn, class, function và API dùng tiếng Anh.  
**Mục tiêu:** Codex phát triển một ứng dụng mua bán đồ cũ thực sự chạy được trên Android, iOS và Web, đủ năm tiêu chí Capstone.  
**Tính chất tài liệu:** Yêu cầu bắt buộc, tiêu chí nghiệm thu, kế hoạch thực hiện và kiểm thử. Không được coi việc tạo file trống, mock UI hoặc TODO là hoàn thành.

## 0. PHẠM VI, GIẢ ĐỊNH, RANH GIỚI

- Ứng dụng tên **ReMarket**: chợ mua bán đồ cũ giữa người dùng (C2C); người bán đăng tin, người mua tìm kiếm, yêu thích, trò chuyện và gửi yêu cầu mua; người bán xác nhận giao dịch ngoài hệ thống. Không tích hợp thanh toán online hoặc vận chuyển trong MVP.
- Một tài khoản vừa mua vừa bán; vai trò `user` và `admin` (admin dùng web). Dữ liệu sản phẩm và tin đăng là dữ liệu thật từ PostgreSQL, không hardcode.
- Dùng **một codebase Expo + React Native Web + TypeScript** để tạo Android, iOS và web responsive. Một số adapter `.native.ts`/`.web.ts` là hợp lệ.
- Dùng **Supabase PostgreSQL + Auth + Storage + Realtime + Edge Functions**. Khóa `anon/publishable` có thể nằm ở app nếu có RLS; **service role và khóa LLM tuyệt đối chỉ nằm ở server/Edge Function**, không đưa vào app.
- Ưu tiên chức năng tối thiểu hoạt động đầy đủ, không thêm đấu giá, ví, bản đồ, Google/Facebook login, thanh toán, phân tích nâng cao, push notifications nếu làm chậm tiêu chí bắt buộc.
- Không được tự đánh dấu các phần yêu cầu tài khoản, credentials, hardware, Apple signing hoặc LLM key là 'PASS' khi chưa xác minh. Cần phân biệt `IMPLEMENTED`, `TESTED`, `BLOCKED_EXTERNAL`, `FAILED`.

## 1. ĐỐI CHIẾU 5 TIÊU CHÍ BẮT BUỘC

| ID | Tiêu chí nguyên văn trong ảnh | Hiện thực bắt buộc | Bằng chứng nghiệm thu |
|---|---|---|---|
| CAP-01 | Clean Architecture 3 lớp nghiêm ngặt (Domain, Data, Presentation), không import UI vào Domain | Domain là TypeScript thuần; Entities, Repository interfaces, Use Cases. Data implement interfaces, local/remote/sync. Presentation chỉ gọi use case qua dependency injection. Dependency inward, tuyệt đối `domain -> data/presentation` = 0. | Test kiến trúc bằng dependency-cruiser/ESLint; unit test use cases; sơ đồ module. |
| CAP-02 | Ít nhất 01 tính năng AI thực sự (On-Device ML Kit / Core ML / TFLite hoặc Streaming LLM API) | **Streaming LLM API**: người bán nhập vài từ khóa, tình trạng, giá; Edge Function gọi API mô hình thật theo dạng stream để gợi ý tiêu đề và mô tả; mobile & web hiển thị token/delta liên tục. Người bán duyệt, sửa trước khi lưu. | Video/thao tác thực với API key thật; kiểm thử stream chunks, abort, lỗi, bảo mật; không dùng response giả khi trình diễn. |
| CAP-03 | Offline-First: dùng CSDL cục bộ (WatermelonDB / Isar / SQLite / Drift) kết hợp Cloud BaaS (Supabase / Firebase) | **SQLite trên Android/iOS qua expo-sqlite**, **IndexedDB trên web** để hỗ trợ web offline; Supabase Postgres là nguồn đồng bộ. Người dùng xem cache và tạo/sửa tin nháp khi mất mạng, có queue đồng bộ và retry. | Airplane mode: xem cache, lưu bản nháp, sửa bản nháp, khôi phục mạng và dữ liệu sync; log queue, test xung đột. |
| CAP-04 | Google Material 3 / Apple HIG, Dark Mode và 60fps mượt mà | React Native Paper MD3; light/dark theo hệ thống và lựa chọn thủ công; điều hướng, safe area, touch targets chuẩn; list dùng FlatList/FlashList phù hợp, ảnh tối ưu; đo frame time trên máy thật. | Ảnh light/dark trên Android/iOS/web; profiler/đo frame trong các thao tác cuộn, chuyển màn hình. 60fps là mục tiêu đo trên thiết bị kiểm thử, không chỉ tuyên bố. |
| CAP-05 | Đóng gói phát hành tự động: tự động ký Release APK/AAB hoặc IPA thông qua Fastlane CI/CD | GitHub Actions chạy lint/typecheck/test, Android Fastlane build signed APK + AAB; macOS runner dùng Fastlane build signed IPA khi có Apple developer account & certificates. Credentials lưu GitHub Secrets. | Workflow logs, release artifacts thực tế, cấu hình signing, bản chạy được; nếu chưa có Apple credentials phải ghi rõ BLOCKED_EXTERNAL, không giả đạt. |

**Lưu ý về tính đúng tiêu chí:** Ảnh yêu cầu 'SQLite hoặc các local DB liệt kê' trên mobile; IndexedDB chỉ là adapter bổ sung cho web, không thay thế SQLite mobile. Streaming LLM API là phương án hợp lệ trong tiêu chí AI; tính năng này cần API key và có thể phát sinh chi phí. Không coi một mock response, thuật toán if/else hoặc chỉ sử dụng OCR thông thường ở web là minh chứng cho streaming LLM.

## 2. STACK & QUY TẮC CHỌN PHIÊN BẢN

- Frontend: Expo SDK tương thích tại thời điểm khởi tạo, React Native, React Native Web, Expo Router, TypeScript strict, React Native Paper (MD3), TanStack Query, React Hook Form + Zod.
- Backend: Supabase PostgreSQL, Supabase Auth (email/password), Supabase Storage (ảnh), Supabase Realtime (chat), Supabase Edge Functions (AI streaming, các thao tác privileged nếu cần).
- Local: expo-sqlite **native**; IndexedDB (ví dụ Dexie) **web**; dùng cùng repository contract / DTO mapping và sync protocol.
- Hình ảnh: expo-image/expo-image-picker; URL upload cloud sau khi online; ảnh chưa upload lưu local URI trên native hoặc Blob/IndexedDB trên web, có giới hạn dung lượng.
- Test: Vitest/Jest theo môi trường tương thích, React Native Testing Library, Playwright web E2E, Maestro hoặc Detox mobile E2E (chọn một và có test chạy được), Supabase local CLI + SQL tests cho RLS, dependency-cruiser hoặc ESLint boundaries.
- Release: GitHub Actions, Fastlane, Gradle, Xcode trên macOS, EAS/dev build khi cần; CI không được coi cloud EAS build là Fastlane nếu yêu cầu chấm bắt buộc qua Fastlane.
- Phải kiểm tra phiên bản từ tài liệu chính thức, pin dependency thực tế có thể cài; không tự đoán phiên bản hoặc chạy `latest` không khóa.

## 3. USER ROLES & MA TRẬN CHỨC NĂNG

| Mã | Actor | Chức năng | Kết quả đúng |
|---|---|---|---|
| AUTH-01 | Guest | Đăng ký bằng email + password | Tạo Supabase auth user, profile; xác nhận email nếu cấu hình yêu cầu. |
| AUTH-02 | Guest | Đăng nhập, quên mật khẩu | Phiên đăng nhập giữ an toàn; email reset; thông báo lỗi rõ. |
| AUTH-03 | User | Đăng xuất, cập nhật tên/số điện thoại tùy chọn/ảnh đại diện | Tự sửa dữ liệu bản thân; không sửa người khác. |
| CAT-01 | All | Trang chủ danh sách tin đang bán | Phân trang/ tải thêm, skeleton, empty/error state. |
| CAT-02 | All | Danh mục, tìm kiếm theo từ khóa, lọc giá/tình trạng, sắp xếp mới nhất/giá | Kết quả query thật, filter phối hợp. |
| CAT-03 | All | Chi tiết tin: ảnh, mô tả, giá VNĐ, tình trạng, vị trí cấp tỉnh/thành (nhập text), người bán | Hiển thị đúng dữ liệu, không lộ thông tin riêng tư. |
| LIST-01 | User | Tạo tin đăng: tên, mô tả, giá, tình trạng, danh mục, 1–5 ảnh | Validate đầu vào; tạo `draft` local; publish lên cloud khi online. |
| LIST-02 | Seller | Xem tin của tôi, sửa, ẩn, xóa mềm, đánh dấu đã bán | Chỉ owner thao tác; offline thay đổi tin nháp, tin cloud đã sync có queue. |
| FAV-01 | User | Lưu/bỏ yêu thích; xem danh sách yêu thích | Không trùng; trạng thái đồng bộ. |
| CHAT-01 | Buyer/Seller | Bắt đầu hội thoại từ tin, gửi/nhận tin nhắn văn bản realtime | Chỉ thành viên cuộc trò chuyện được đọc/gửi; lịch sử có phân trang. |
| ORDER-01 | Buyer | Gửi yêu cầu mua hàng (không thanh toán) | Ghi yêu cầu `pending`, không tự trừ tiền, không tự đánh dấu hoàn thành. |
| ORDER-02 | Seller | Chấp nhận / từ chối, xác nhận đã giao; Buyer xác nhận hoàn tất | Trạng thái hợp lệ, tránh hai người mua cùng chốt một tin. |
| AI-01 | Seller | Nhập thông tin rồi bấm “AI viết mô tả”, thấy nội dung xuất hiện dần | Gọi LLM stream thật; có huỷ, lỗi, retry và người dùng duyệt bản nháp. |
| OFF-01 | User | Duyệt cache danh sách/chi tiết đã xem khi offline | Gắn nhãn dữ liệu có thể cũ và trạng thái kết nối. |
| OFF-02 | Seller | Lưu/sửa nháp khi offline, tự sync khi online | Không mất dữ liệu; trạng thái `pending/syncing/synced/failed/conflict`. |
| ADMIN-01 | Admin (web) | Xem quản lý tin / ẩn tin vi phạm / khóa tài khoản theo chính sách tối thiểu | Admin-only (claim/role server verified), audit log. |

**Không yêu cầu ở MVP:** thanh toán thẻ/COD tích hợp đơn vị giao vận, voucher, đánh giá, gọi video, location GPS, AI tìm sản phẩm bằng ảnh.

## 4. MÀN HÌNH VÀ ĐIỀU HƯỚNG

### Public / đăng nhập
- `/` trang chủ: thanh tìm kiếm, danh mục, filter, thẻ tin và phân trang.
- `/listing/[id]`: chi tiết tin, ảnh, xem người bán, liên hệ, lưu tin.
- `/auth/sign-in`, `/auth/sign-up`, `/auth/forgot-password`: xác thực.

### Đã đăng nhập
- `/(tabs)/home`: trang chủ; `/(tabs)/favorites`: yêu thích; `/(tabs)/sell`: tạo tin; `/(tabs)/messages`: danh sách chat; `/(tabs)/profile`: hồ sơ.
- `/listing/create`, `/listing/edit/[id]`, `/my-listings`, `/chat/[id]`, `/requests`, `/settings`.
- `/admin`: dashboard đơn giản, kiểm duyệt tin, quản lý tài khoản (web; vẫn enforce server-side).

### Yêu cầu từng màn hình
- Responsive: web desktop max-width hợp lý với sidebar/navigation; web mobile và native dùng bottom tabs. Cả web/mobile chia sẻ presentation logic, chỉ tách layout khi cần.
- Tất cả form có validation, inline error, trạng thái loading/empty/error/success; menu và nút không được vô hiệu không có giải thích.
- Material 3 tokens: primary/secondary/surface/error/onSurface, elevation, shape, spacing 4/8/12/16/24, typography, icon.
- Dark Mode: `system | light | dark`, lưu lựa chọn local, tránh flash sai theme lúc startup.
- Hỗ trợ phông chữ tiếng Việt, accessibility label, contrast, focus/keyboard trên web, touch size tối thiểu hợp lý.

## 5. CLEAN ARCHITECTURE — BẮT BUỘC

### 5.1 Dependency rule
- `domain/`: **không** import `react`, `react-native`, `expo-*`, `@supabase/*`, component, router, native SDK, web APIs hoặc data layer.
- `data/`: import `domain`; chứa DTO, mappers, implementation repository, storage adapter và sync engine. Không import `presentation/`.
- `presentation/`: import `domain` và `app/composition` (dependency injection) theo public API; không gọi Supabase client hoặc SQLite trực tiếp trong screen/hooks/component.
- `app/` chỉ định route và composition root; `core/` chứa config, DI, logging, typed errors; không đưa business logic trực tiếp trong routes.
- Domain entities và use cases TypeScript thuần, unit test được không cần thiết bị hoặc DB.

### 5.2 Các domain module
- `auth`: `User`, `SignIn`, `SignUp`, `GetCurrentUser`, `SignOut`.
- `catalog`: `Listing`, `Category`, `SearchListings`, `GetListingById`.
- `listing`: `CreateDraft`, `PublishListing`, `UpdateListing`, `MarkSold`, `HideListing`.
- `favorite`: `ToggleFavorite`, `GetFavorites`.
- `chat`: `Conversation`, `Message`, `StartConversation`, `SendMessage`.
- `request`: `PurchaseRequest`, `CreatePurchaseRequest`, `DecidePurchaseRequest`, `CompleteRequest`.
- `ai`: `StreamListingSuggestion`, `CancelSuggestion`.
- `sync`: `PendingMutation`, `QueueMutation`, `SyncPendingChanges`, `ResolveConflict`.

### 5.3 Repository contracts ví dụ
```ts
export interface ListingRepository {
  list(query: ListingQuery): Promise<Paginated<Listing>>;
  getById(id: string): Promise<Listing | null>;
  saveDraft(input: ListingDraftInput): Promise<ListingDraft>;
  publish(draftId: string): Promise<Listing>;
}
export interface AIDescriptionRepository {
  streamSuggestion(input: AISuggestionInput, signal?: AbortSignal): AsyncIterable<string>;
}
export interface ConnectivityRepository { isOnline(): Promise<boolean>; }
```

### 5.4 Kiểm tra kiến trúc tự động
- `pnpm arch:check` kiểm tra các import bị cấm, trả exit code khác 0 nếu sai.
- `pnpm test:unit` mock repository ở Domain và chạy use cases.
- Không được bypass bằng alias, dynamic require hoặc import gián tiếp qua barrel.

## 6. CẤU TRÚC THƯ MỤC YÊU CẦU

```text
remarket/
├── AGENTS.md                         # Quy tắc cho Codex (file kèm theo)
├── PROJECT_SPEC.md                   # Tài liệu này
├── README.md                         # Onboarding và demo
├── package.json / pnpm-lock.yaml
├── app.config.ts / eas.json
├── tsconfig.json / eslint.config.*
├── .env.example                      # Chỉ biến mẫu, không có khóa thật
├── src/
│   ├── app/                          # Expo Router route files, mỏng
│   │   ├── _layout.tsx
│   │   ├── index.tsx
│   │   ├── (tabs)/
│   │   ├── auth/
│   │   ├── listing/
│   │   ├── chat/
│   │   ├── admin/
│   │   └── settings.tsx
│   ├── domain/
│   │   ├── auth/{entities,repositories,use-cases}/
│   │   ├── catalog/{entities,repositories,use-cases}/
│   │   ├── listing/{entities,repositories,use-cases}/
│   │   ├── favorite/{entities,repositories,use-cases}/
│   │   ├── chat/{entities,repositories,use-cases}/
│   │   ├── request/{entities,repositories,use-cases}/
│   │   ├── ai/{repositories,use-cases}/
│   │   └── sync/{entities,repositories,use-cases}/
│   ├── data/
│   │   ├── remote/{supabase,edge-functions}/
│   │   ├── local/{sqlite,indexeddb}/
│   │   ├── repositories/
│   │   ├── mappers/
│   │   └── sync/{queue,engine,conflicts}/
│   ├── presentation/
│   │   ├── features/{auth,catalog,listing,favorite,chat,request,ai,admin}/
│   │   ├── components/
│   │   ├── hooks/
│   │   └── theme/
│   ├── core/{config,di,errors,logger}/
│   └── shared/{types,utils,constants}/
├── supabase/
│   ├── config.toml
│   ├── migrations/
│   ├── seed.sql
│   ├── functions/ai-listing-suggestion/
│   └── tests/                          # SQL/RLS test
├── tests/
│   ├── unit/
│   ├── integration/
│   ├── web-e2e/
│   ├── mobile-e2e/
│   ├── performance/
│   └── fixtures/
├── fastlane/                           # Shared docs and/or Fastfile
├── android/fastlane/                   # Android lane sau expo prebuild
├── ios/fastlane/                       # iOS lane sau expo prebuild
├── .github/workflows/{ci,android-release,ios-release}.yml
└── docs/{ARCHITECTURE,API,DB,TEST_PLAN,TEST_REPORT,RELEASE,DEMO,TRACEABILITY}.md
```

**Quy tắc:** `android/` và `ios/` được sinh qua Expo prebuild và chỉ commit các file native cần duy trì; Codex phải quyết định chiến lược prebuild trong README và đảm bảo Fastlane có native project đúng trước build. Không tạo hai ứng dụng frontend độc lập trừ khi có căn cứ kỹ thuật bắt buộc.

## 7. THIẾT KẾ POSTGRESQL (SUPABASE)

### 7.1 Các bảng chính

| Table | Cột chính | Ràng buộc |
|---|---|---|
| `profiles` | `id uuid pk references auth.users`, `display_name text`, `avatar_path text`, `phone text null`, `status text`, `created_at` | Owner read/update; public projection giới hạn dữ liệu; không công khai số điện thoại theo mặc định. |
| `user_roles` | `user_id uuid`, `role text` (`user/admin`) | Chỉ server admin có quyền cấp quyền; user không tự nâng quyền. |
| `categories` | `id uuid`, `name`, `slug`, `is_active`, `sort_order` | Public read, admin write. |
| `listings` | `id uuid`, `seller_id uuid`, `category_id uuid`, `title text`, `description text`, `price numeric(14,0)`, `condition text`, `city text`, `status text`, `version integer`, `created_at`, `updated_at`, `deleted_at` | Giá >=0; status in draft/published/hidden/sold; owner write, guest chỉ đọc published; cập nhật version optimistic. |
| `listing_images` | `id uuid`, `listing_id uuid`, `storage_path`, `position int` | 1–5 ảnh trước publish, validate ownership. |
| `favorites` | `user_id uuid`, `listing_id uuid`, `created_at` | Unique (user_id, listing_id), chỉ user sở hữu CRUD. |
| `conversations` | `id uuid`, `listing_id uuid`, `buyer_id uuid`, `seller_id uuid`, `created_at` | Unique (listing_id,buyer_id,seller_id), cấm tự chat với mình. |
| `messages` | `id uuid`, `conversation_id uuid`, `sender_id uuid`, `body text`, `created_at` | Chỉ participants read/send, content length limit. |
| `purchase_requests` | `id uuid`, `listing_id uuid`, `buyer_id uuid`, `seller_id uuid`, `status text`, `created_at`, `updated_at` | State transitions server checked; unique active request tùy mô hình; seller không tự làm buyer. |
| `audit_logs` | `id uuid`, `actor_id`, `action`, `target_type`, `target_id`, `created_at` | Admin-only read; server write. |

### 7.2 Index / performance
- `listings(status, created_at desc)`, `(category_id,status)`, `(seller_id,status)`, index price; tìm kiếm có thể dùng `pg_trgm` hoặc full-text Vietnamese theo giới hạn PostgreSQL, fallback ILIKE escaped có pagination.
- `messages(conversation_id,created_at desc)`, `favorites(user_id)`, `purchase_requests(buyer_id,status)` và `(seller_id,status)`.
- `updated_at` set server-side; migrations bất biến, có down/rollback strategy nêu rõ.

### 7.3 Bảo mật và tính nhất quán
- **RLS enabled** trên mọi bảng public; chính sách cụ thể cho SELECT/INSERT/UPDATE/DELETE. Không tin `seller_id` từ client: check `auth.uid()`; không cho sửa seller ownership. Supabase Storage policies gắn owner path `userId/listingId/...` và MIME/size limits.
- Public read tránh expose `profiles.phone`; xem người bán qua restricted view / explicit fields.
- Purchase request acceptance: dùng PostgreSQL function `accept_purchase_request` trong transaction, lock listing, validate seller, status chưa sold, đổi trạng thái một cách atomic; không chấp nhận hai yêu cầu cùng lúc. Chỉ grant execute phù hợp.
- Mọi migration chạy được từ DB trống; seed categories + tài khoản demo tùy chọn thông qua script dev không hardcode credential prod.

## 8. DATA & OFFLINE-FIRST — LUỒNG THỰC TẾ

### 8.1 Local database (native SQLite)
Bảng local tối thiểu: `cached_listings`, `cached_listing_images`, `local_drafts`, `pending_mutations`, `sync_metadata`. Chat/history có thể cache read-only và yêu cầu online để gửi tin nhắn ở MVP; UI báo rõ, **không tuyên bố chat offline** nếu chưa có queue. Thiết kế SQLite migration versioned, indexes và transaction.

### 8.2 Web local database
- Adapter IndexedDB tương đương (`cached_listings`, `local_drafts`, `pending_mutations`, `sync_metadata`), thay vì cố chạy `expo-sqlite` web chưa cấu hình WASM/SharedArrayBuffer.
- Service worker/PWA caching là tùy chọn hỗ trợ mở lại website khi offline, nhưng nếu không triển khai SW thì phải mô tả giới hạn web reload offline; không hứa cả web offline đầy đủ khi chưa test.

### 8.3 Read path
1. Load local cache trước (cache-first), hiển thị nhãn `Đang dùng dữ liệu đã lưu`.
2. Nếu online: fetch Supabase, cập nhật cache atomically, cập nhật UI.
3. Offline không gọi API vòng lặp; cho phép xem các bản đã cache; phân biệt chưa tải và không tồn tại.

### 8.4 Write path
1. Khi tạo/sửa bản nháp, ghi local transaction + append `pending_mutations` cùng một transaction.
2. Queue entry: `{id, operation, entityType, entityId, payload, baseVersion, attempts, createdAt, status, idempotencyKey}`.
3. Khi online hoặc app active: sync worker chạy **1 instance**, theo thứ tự, retry exponential backoff + jitter và max attempts; tránh duplicate qua idempotency.
4. Ảnh local: upload sau khi có mạng, rồi mới publish tin, dùng stable local IDs/remote ID mapping; dọn orphan upload khi rollback.
5. Conflict: server `version` mới hơn `baseVersion` => `conflict`, không ghi đè âm thầm; MVP cho người dùng chọn `Giữ bản trên máy` (retry sau khi refresh) hoặc `Lấy bản trên server`.
6. Logout: clear session và cache dữ liệu riêng tư đúng người; không lộ nháp người trước nếu tài khoản mới đăng nhập.

### 8.5 Test bắt buộc
- Tạo 2 nháp offline; kill app / mở lại thấy còn; reconnect chỉ tạo 2 tin, không nhân đôi.
- Sửa 1 nháp nhiều lần offline, sync kết quả mới nhất.
- API lỗi 503/timeout, queue không mất; retry sau mạng phục hồi.
- Cùng một tin sửa trên 2 thiết bị => phát hiện conflict.
- Đổi account => không truy cập local data người khác.

## 9. AI STREAMING LLM — TÍNH NĂNG THỰC

### 9.1 UX
Form tạo tin có `Tiêu đề`, `Danh mục`, `Tình trạng`, `Giá`, `Điểm nổi bật` và nút **✨ AI gợi ý nội dung**. AI trả về `suggestedTitle` và `suggestedDescription` dựa trên thông tin người dùng cung cấp, hiện dần trong preview. User bấm `Sử dụng gợi ý` để chép vào form, hoặc chỉnh/xóa; AI không tự publish.

### 9.2 Architecture
- Presentation -> `StreamListingSuggestionUseCase` (Domain) -> `AIDescriptionRepository` (Domain contract) -> `SupabaseStreamingAIRepository` (Data) -> protected `ai-listing-suggestion` Edge Function.
- Function xác thực JWT của Supabase; rate limit per-user; validate length, strip unsafe control chars; HTTPS; server gọi **LLM provider supporting streaming** với key trong server secret. Dùng `ReadableStream`/SSE hoặc NDJSON, event protocol `delta`/`complete`/`error`, giữ stream end-to-end không buffer toàn bộ.
- **Không dùng `EXPO_PUBLIC_...` cho AI key.** Có thời gian chờ tối đa, `AbortController`, giới hạn token, rate limiting, log không chứa PII, phản hồi khi quota vượt.
- Tránh bịa đặc điểm sản phẩm: system instruction ghi nội dung marketing trung tính, chỉ từ field đã nhập; không tự tạo thương hiệu, tình trạng hoặc bảo hành chưa cung cấp.
- Có `AI_PROVIDER_BASE_URL`, `AI_MODEL`, `AI_API_KEY` trong Edge Function secrets; do not hardcode provider hoặc model chưa xác minh. Adapter hỗ trợ OpenAI-compatible streaming nếu provider chọn có đúng API tương thích.
- **Nếu chưa có key**: UI hiện cấu hình chưa sẵn sàng; người dùng vẫn đăng tin thủ công. Trạng thái AI không được đánh `TESTED` hoặc `CAP-02 PASS` cho đến khi gọi stream thật với key hợp lệ.

### 9.3 Test AI
- Unit: prompt input validation, JSON/delta parsing chunk split, cancel, timeout, malformed SSE, rate limit mapping.
- Integration: test Edge Function auth invalid/valid, secret not leaked, permission, stream multiple chunks, error handling.
- Manual E2E: nhập `Áo khoác cũ, còn tốt, 150000 VND`, thấy nội dung AI hiện tăng dần, xác nhận edit và save; chụp log network streaming và video demo.

## 10. API CONTRACT & TRẠNG THÁI

Frontend Data Layer dùng Supabase PostgREST/Realtimes trực tiếp theo RLS cho CRUD an toàn; thao tác đặc quyền/bảo toàn nhất quán dùng RPC hoặc Edge Functions. Mỗi repository trả Domain Entity, không leak PostgREST response type lên Presentation.

| Operation | Cách gọi | Auth | Validate/Response |
|---|---|---|---|
| list listings | `listings.select` published paginated | optional | filter validated, order whitelist |
| get listing | listing + images + sanitized seller fields | optional | 404/hidden mapped error |
| create/update listing | repository + RLS | required | owner, Zod, version check |
| upload image | Supabase Storage | required | MIME JPEG/PNG/WebP; max size configurable; path owner |
| toggle favorite | upsert/delete | required | unique key, idempotent |
| start conversation | insert/upsert + RLS | required | buyer != seller |
| send message | insert + realtime subscription | required | participant, max length |
| request purchase | insert or RPC | required | one request per applicable scope |
| accept request | secured RPC transactional | seller | only one successful acceptance |
| stream AI | Edge Function `ai-listing-suggestion` | required | delta, complete, error |
| admin moderate | Edge/RPC privileged | admin | audit log |

**Global error model:** `UNAUTHENTICATED`, `FORBIDDEN`, `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `NETWORK_OFFLINE`, `RATE_LIMITED`, `SERVER_ERROR`. UI message tiếng Việt và retry phù hợp.

## 11. KIỂM THỬ — BỘ TEST TỐI THIỂU

### 11.1 Scripts chính
```bash
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm arch:check
pnpm test:unit
pnpm test:integration
pnpm test:rls
pnpm test:web:e2e
pnpm test:mobile:e2e
pnpm test:all
pnpm web:build
```
`test:all` phải chạy được các test tự động hỗ trợ CI và có ghi rõ nhóm E2E cần emulator/secret. Không được lén bỏ qua script bằng `echo PASS`.

### 11.2 Test case matrix (gắn requirement ID)

| Test ID | Requirement | Kịch bản | Kỳ vọng |
|---|---|---|---|
| T-001 | AUTH-01 | Đăng ký email hợp lệ / trùng / password yếu | Hợp lệ thành công; lỗi đúng trường |
| T-002 | AUTH-02 | Đăng nhập sai và đúng, đăng xuất | Không lộ session; redirect đúng |
| T-003 | CAT-01/02 | List, search keyword, filter giá và danh mục, sort | Correct DB results & pagination |
| T-004 | LIST-01 | Tạo tin với missing title, price âm, >5 ảnh | Validation ngăn publish |
| T-005 | LIST-01/02 | Tạo, sửa, ẩn, đánh dấu đã bán | DB trạng thái tương ứng; owner only |
| T-006 | FAV-01 | Bấm yêu thích hai lần | Không duplicate, toggle đúng |
| T-007 | CHAT-01 | 2 user gửi nhận, user thứ ba đọc chat | 2 user nhận, bên thứ ba bị RLS chặn |
| T-008 | ORDER-01/02 | Hai người mua cùng gửi request, seller accept đồng thời | Chỉ 1 yêu cầu accepted, nhất quán |
| T-009 | CAP-01 | Chèn import presentation vào domain trong fixture | `arch:check` FAIL; bỏ import thì PASS |
| T-010 | CAP-02 | AI real stream token/delta, cancel, invalid key | Stream thật; cancel dừng; lỗi rõ, không fake |
| T-011 | CAP-03 | Airplane mode: read cache, save 2 drafts, restart, reconnect | Không mất dữ liệu/không duplicate |
| T-012 | CAP-03 | Conflict version across devices | Phát hiện và UI giải quyết |
| T-013 | CAP-04 | Đổi light/dark/system, restart | Theme giữ đúng; native/web đầy đủ |
| T-014 | CAP-04 | Scroll list ~100 item và chuyển màn | Đo profiler frame trên thiết bị, báo FPS thực tế |
| T-015 | CAP-05 | CI push PR / release tag | CI xanh; Android signed APK/AAB; IPA khi có Apple secrets |
| T-016 | SEC | User A sửa tin User B, user tự gán admin | Server/RLS từ chối |
| T-017 | SEC | User thứ ba truy cập ảnh private/AI API thiếu token | Từ chối theo policy |
| T-018 | WEB | Web desktop 1440px, mobile 390px, refresh deep link | Responsive, route không 404 |
| T-019 | MOB | Android real/emulator và iOS simulator/device | Các luồng chính hoạt động không crash |
| T-020 | OFF-02 | Queue retry sau timeout, đổi user | Retry đúng, không rò local data |

### 11.3 Điều kiện hoàn thành kiểm thử
- Unit tests cho **tất cả use cases chính**; mục tiêu tối thiểu 80% line coverage của `src/domain` (coverage không thay thế test hành vi).
- Integration tests CRUD/RLS/transaction; ít nhất một full happy path E2E web và một mobile.
- Bất kỳ test nào bị skip phải ghi lý do trong `docs/TEST_REPORT.md`, không tính là pass.
- Lưu report: ngày, môi trường OS/browser, lệnh chạy, log/artefact, PASS/FAIL/BLOCKED, lỗi còn lại.
- Performance 60fps: đo thực nghiệm với release/profile build trên thiết bị xác định, ghi average/p95 frame time và dropped frames; nếu không đạt phải tối ưu và ghi limitation.

## 12. CI/CD FASTLANE — CỤ THỂ

### 12.1 GitHub Actions CI
- Trigger pull_request, push vào `develop`/`main` (theo branch thực tế).
- Jobs: setup Node & pnpm, cache, install frozen, lint, TypeScript, architecture check, unit tests, web build; local Supabase service cho integration/RLS tests; browser E2E với Playwright.
- Không cho release chạy khi test fail.

### 12.2 Android Release
- Trigger `v*` tag hoặc workflow_dispatch.
- Linux runner setup Java/Android SDK/Ruby/bundler; `expo prebuild --platform android` theo cách tương thích với repo; Fastlane lane `android release` thực thi Gradle `assembleRelease` **và** `bundleRelease` với keystore đã truyền an toàn; upload signed `.apk` và `.aab` vào GitHub Actions artifacts.
- Secrets: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` và cấu hình signing Gradle. Không log secrets.
- Verify signed artifacts bằng `apksigner verify` / `jarsigner` nếu phù hợp; không chỉ kiểm tra file tồn tại.

### 12.3 iOS Release
- macOS runner + Xcode + Ruby/Bundler; `expo prebuild --platform ios`; Fastlane lane `ios release`, code signing qua Apple Developer Team, certificates & provisioning profiles (có thể dùng `match`), `build_app` tạo `.ipa` và upload artifact.
- Secrets cần thiết theo chiến lược chọn: Apple API key/cert/profile/match secrets, team ID. Tài khoản Apple Developer hợp lệ thường là điều kiện ngoại vi để tạo IPA ký phân phối.
- Khi thiếu credential: workflow báo **BLOCKED_EXTERNAL**, có `docs/RELEASE.md` hướng dẫn chính xác, không giả pass bằng unsigned `.app` hoặc tạo artifact đặt tên `.ipa` giả.

### 12.4 Web Deploy
- `pnpm web:build` tạo static bundle hoặc output phù hợp; cấu hình URL + deep link fallback; triển khai lên hosting phù hợp (ví dụ Vercel/Netlify/Expo Hosting). Web hosting không thay thế Fastlane CI/CD bắt buộc.

## 13. ENV & SECURITY CHECKLIST

`.env.example` frontend:
```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
EXPO_PUBLIC_APP_ENV=development
```
Edge Function secrets (không đưa vào `.env.example` của client và không commit):
```text
AI_PROVIDER_BASE_URL
AI_MODEL
AI_API_KEY
```
- Cấu hình redirect links cho auth reset và web/native; validate env ngay startup.
- Ban đầu cấu hình Supabase local qua CLI, migrations reproducible, storage buckets và policies.
- Không dùng service_role trong client, không hardcode mật khẩu demo, không phát hành secrets trong release logs, không bỏ RLS để test nhanh.
- Rate limiting AI và upload; sanitize lỗi gửi người dùng; các nguyên tắc bảo mật dữ liệu cá nhân tối thiểu.

## 14. THỨ TỰ TRIỂN KHAI CODEx — 10 PHASES, KHÔNG ĐƯỢC BỎ PHASE

| Phase | Nội dung | Deliverable | Gate trước khi sang phase kế |
|---|---|---|---|
| P00 | Kiểm tra môi trường/repo, tạo docs, dependency, scripts, ticket/checklist | README, AGENTS, package, .env.example, kế hoạch | `pnpm install`, lint/typecheck cơ bản |
| P01 | Foundation Expo Android/iOS/Web; Expo Router, Paper MD3 theme; Supabase local connection | App chạy 3 platform, light/dark | Android/Web smoke; iOS build/simulator nếu có |
| P02 | Clean Architecture scaffold + DI + boundary rules | Domain/Data/Presentation + unit tests | `arch:check`, test use cases đầu tiên |
| P03 | PostgreSQL schema + migrations + RLS + auth profile | DB, Auth screens, SQL tests | T-001, T-002, T-016; RLS pass |
| P04 | Catalog, search, filters, details, image storage, CRUD tin | Core listings | T-003, T-004, T-005 |
| P05 | SQLite/IndexedDB, local drafts, sync queue & conflict | Offline-first thật | T-011, T-012, T-020 offline test |
| P06 | Favorite, chat realtime, request mua | Luồng mua-bán end-to-end | T-006, T-007, T-008 |
| P07 | AI streaming function & client, live test | AI suggestion thật | T-010 với key; khi thiếu key BLOCKED_EXTERNAL |
| P08 | Admin minimal; MD3/HIG polish, dark, accessibility, performance | Responsive UI + profile report | T-013, T-014, T-018, T-019 |
| P09 | Automated tests full, web build, Fastlane Android/iOS CI, docs demo | Artifacts + reports + traceability | T-015, all scripts, release notes |

**Quan trọng:** P05 có thể triển khai từ sớm theo kiến trúc; tuy nhiên không được chốt CAP-03 nếu chỉ cache màn hình mà không có local write/sync.

## 15. DEFINITION OF DONE / MỐC NGHIỆM THU CUỐI

Một phase/task chỉ được xem là DONE khi:
1. Mã nguồn có chức năng thực (không TODO/mock trừ fixture test), có validation/error handling.
2. UI Android/iOS/Web đúng phạm vi; nếu native iOS không có runner, ghi rõ chưa test.
3. Unit/integration/E2E tương ứng pass; arch check không sai; `typecheck`/`lint` pass.
4. Các quy tắc RLS được kiểm tra, secret không leak, migrations chạy từ DB trống.
5. Tài liệu thay đổi được cập nhật, test report nêu rõ bằng chứng.
6. Commit riêng theo task, stage chọn lọc; không push force, không tự merge main, không commit `.env`, private keys.

**Hệ thống hoàn thành** chỉ khi 5 CAP IDs có bằng chứng đạt và demo luồng `đăng ký → đăng tin → AI gợi ý → lưu bản nháp offline → sync → tìm tin → chat → gửi yêu cầu → chấp nhận → hoàn tất`; đồng thời `pnpm test:all` và release workflows có kết quả rõ ràng. Khi thiếu secret/ký iOS phải báo là chưa đạt tiêu chí phát hành iOS, không tuyên bố hoàn thành toàn bộ.

## 16. CHECKLIST CHO GIẢNG VIÊN VÀ DEMO

- [ ] Sơ đồ 3 lớp + ví dụ use-case/repository; arch check output PASS.
- [ ] Android app chạy; iOS chạy hoặc có evidence build/sign; website mở được.
- [ ] PostgreSQL migrations, RLS tests, dữ liệu user thật.
- [ ] AI realtime delta stream với backend và AI key thật.
- [ ] Mất mạng vẫn đọc cache/tạo nháp, bật mạng thấy sync, không duplicate.
- [ ] MD3 Light/Dark, video đo performance trên thiết bị, report target 60fps.
- [ ] GitHub Actions CI, Fastlane signed Android APK/AAB, signed iOS IPA hoặc external blocker công khai.
- [ ] `docs/TEST_PLAN.md`, `docs/TEST_REPORT.md`, `docs/TRACEABILITY.md`, `docs/RELEASE.md`, `docs/DEMO.md` cập nhật.

## 17. TÀI LIỆU CHÍNH THỨC ĐỂ CODEX TRA CỨU

- Expo Router: https://docs.expo.dev/router/introduction/
- Expo Web: https://docs.expo.dev/workflow/web/
- Expo SQLite: https://docs.expo.dev/versions/latest/sdk/sqlite/
- Expo + Supabase: https://docs.expo.dev/guides/using-supabase/
- Supabase RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
- React Native Paper themes: https://oss.callstack.com/react-native-paper/docs/guides/theming
- Fastlane: https://docs.fastlane.tools/

**Quy tắc:** Khi tài liệu yêu cầu một API/phiên bản không còn tương thích, Codex phải kiểm tra tài liệu chính thức, ghi quyết định trong `docs/ARCHITECTURE.md`, sửa phương án nhưng không được loại bỏ tiêu chí Capstone.
