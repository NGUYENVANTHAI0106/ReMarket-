# ReMarket Requirement Traceability

| Requirement | Implementation | Test |
|---|---|---|
| AUTH-01/02 | Supabase auth repository/use cases/screens | auth use-case unit tests; live demo seller password grant currently HTTP 500 `Database error querying schema`, hosted login not verified |
| CAT-01/02/03 | `src/app/(tabs)/home.tsx`, responsive `src/app/listing/[id].tsx`, `SupabaseListingRepository`, category use case | listing use-case tests; Playwright desktop/mobile guest catalog and price-range validation/reset test; live database filter combinations and Storage remain unverified |
| LIST-01 | `CreateListingUseCase`, `ListingEditor`, `SupabaseListingRepository.createDraft/uploadImage`, Storage migrations | unit tests cover 1–5 image validation, verified seller ID, owner-prefixed upload path and Blob MIME; live Storage upload awaits migration/deployment and seller account |
| LIST-02 | `/my-listings`, `/listing/edit/[id]`, pending workflow, position-sorted `listing_images` and signed primary thumbnails | listing/admin repository tests; live owner/RLS test pending |
| AUTH-03 | `src/app/(tabs)/profile.tsx`, `SupabaseAuthRepository`, phone RPC, avatar Storage, appearance provider | typecheck/lint/web build; authenticated profile/avatar live test blocked by demo login failure |
| FAV-01 | favorite repository/use cases and `src/app/(tabs)/favorites.tsx`; listing detail loads/toggles real favorite state; catalog and Favorites use 2/3/4-column grids with square images; cards can toggle saved state | dedicated favorite use-case tests (4); live authenticated test awaits working demo login |
| CHAT-01 | chat repository reuses `(listing_id,buyer_id)` conversation; `messages` subscription, UI merges history/send/Realtime by message ID, and `20261128123700_listing_access_and_chat_realtime.sql` | chat use-case tests; migration adds messages to Realtime publication and constrains conversation insert; hosted RLS/realtime awaits deployment |
| NAV-01 | `PersistentBottomBar` rendered beside root Stack; native nested tab bar hidden; labels localized | Playwright desktop/mobile checks tab visibility on listing details and absence on auth routes; visual native verification pending |
| ORDER-01/02 / REVENUE-01 | purchase request repository/requests screen; `20261128153000_pending_moderation_and_sales_revenue.sql` atomically marks accepted listing sold, snapshots `sale_price`, rejects competing pending requests, and exposes seller-only revenue RPC | request/revenue use-case and repository tests; 28 PgTAP assertions added; not run against Supabase |
| OFF-01/02 | SQLite/IndexedDB adapters, mutation queue and `SupabaseMutationExecutor` deterministic image upload | sync and executor unit tests; device/browser airplane-mode/restart/reconnect acceptance remains unverified |
| AI-01 | streaming Edge Function and client SSE parser; OPTIONS and CORS response headers | client parser tests; direct Gemini provider stream PASS; hosted Edge endpoint previously HTTP 404, so end-to-end AI is not PASS |
| ADMIN-01 / REVIEW-01 | `src/app/admin.tsx`, pending-first image queue, approve/reject RPC, `user_roles`, `audit_logs`; pending excluded from public RLS | moderation use-case/repository tests; role guard and SQL assertions present; migration/live non-admin denial not verified |
| CAP-01 | three-layer structure/dependency-cruiser | arch:check |
| CAP-05 | GitHub Actions/Fastlane signing inputs | workflows/Fastlane exist; local debug keystore verified; signed artifacts BLOCKED_EXTERNAL on production Android signing secrets/runner and Apple credentials |

## Verification update (2026-11-28)

- Local gates: typecheck, lint, arch:check (111 modules/314 dependencies), test:all (15 files/41 tests), web:build, and Playwright web E2E (6/6) PASS.
- Supabase REST `profiles`, `categories`, `listings` returns HTTP 200. Public RLS exposes 6 profiles, 5 active categories, and 12 published seeded listings with 12 image URLs. Draft/sold rows are not visible to anon, so total 15 is not independently verified.
- Seed profile display names are present, but password sign-in returns HTTP 500 (`Database error querying schema`); favorites/chat/purchase rows and seller-owned listing count cannot be verified through authenticated APIs.
- Direct Gemini streaming is HTTP 200; `/functions/v1/ai-listing-suggestion` currently returns HTTP 404.
- Root `/` now opens the public catalog; Playwright desktop/mobile verifies the search UI renders for guests. Listing image/Storage auth remains subject to live verification.
- Local source now contains admin role guard + audit moderation RPC, request insert/transition guards, offline image/idempotency sync, and Edge CORS. Their SQL migration is not applied remotely and hosted flows remain unverified.
- Listing/detail/favorites/chat UI changes pass the local gates above. New migration grants the requested table/storage operations, enforces the seller-owned image folder policy, validates conversations against the published listing owner, and adds messages to `supabase_realtime`.
- Pending moderation and sales revenue are implemented locally in `20261128153000_pending_moderation_and_sales_revenue.sql`; status guard prevents seller self-approval, admin can read pending images, and acceptance snapshots the sale price while rejecting competing requests. Migration/PgTAP remain unverified against hosted Supabase.
- `pnpm` and Supabase CLI are unavailable on PATH; quality scripts were invoked through installed `node_modules\\.bin\\*.cmd` binaries. The new SQL migration and PgTAP assertions have not been run against a Supabase database.
- Gemini calls remain server-side through the Edge Function; a direct browser fallback is intentionally not implemented because it would expose `AI_API_KEY` in the web bundle. Hosted Edge Function 404/configuration remains an external blocker.
