# ReMarket Test Plan

## Automated gates
- `pnpm lint`
- `pnpm typecheck`
- `pnpm arch:check`
- `pnpm test:unit`
- `pnpm test:performance`
- `pnpm web:build`
- `pnpm test:web:e2e`
- `pnpm test:mobile:e2e`
- `pnpm test:rls`

## Matrix
- T-001..T-020 from PROJECT_SPEC.md.
- RLS tests verify table isolation and server-side transaction behavior.
- Offline tests verify cache-first read, queue persistence, retry and conflict.
- AI tests remain BLOCKED_EXTERNAL until a real provider key is configured.
- iOS/Android signed artifacts remain external until credentials exist.
