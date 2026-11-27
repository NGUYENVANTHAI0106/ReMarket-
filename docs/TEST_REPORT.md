# ReMarket Test Report

Report date: 2026-11-27

| Check | Status | Evidence |
|---|---|---|
| typecheck | PASS | `tsc --noEmit` exit 0 |
| lint | PASS | 0 errors |
| arch:check | PASS | no dependency violations |
| test:unit | PASS | 13 domain use-case tests, including email-confirmation state |
| test:performance | PASS | 1 frame-benchmark test passed |
| test:all | PASS | 6 Vitest files, 14 tests passed |
| web:build | PASS | `dist/` web export generated |
| web:e2e | PENDING_AUTOMATION | Playwright config/spec added; browser/runtime install required |
| mobile:e2e | PENDING_AUTOMATION | Maestro flow added; requires emulator/device |
| RLS | PENDING_EXTERNAL | Supabase local CLI/project required |
