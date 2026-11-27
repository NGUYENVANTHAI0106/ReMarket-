# ReMarket Requirement Traceability

| Requirement | Implementation | Test |
|---|---|---|
| AUTH-01/02 | Supabase auth repository/use cases/screens | auth use-case unit tests |
| CAT-01/02/03 | listing repository, home, detail routes | listing use-case tests |
| LIST-01/02 | listing create/publish/update RLS | LIST validation unit tests |
| FAV-01 | favorite repository/use cases | favorites UI |
| CHAT-01 | chat repository, Realtime subscription, route | chat use-case tests |
| ORDER-01/02 | purchase request repository/RPC | request use-case tests |
| OFF-01/02 | SQLite/IndexedDB sync adapters and queue engine | sync unit tests |
| AI-01 | streaming Edge Function and client | live test BLOCKED_EXTERNAL |
| ADMIN-01 | RLS/admin migration | RLS test pending |
| CAP-01 | three-layer structure/dependency-cruiser | arch:check |
| CAP-05 | GitHub Actions/Fastlane | signed builds BLOCKED_EXTERNAL |
