# InviteCraft — Test & Verification Results

## Automated Checks (2026-12-19)
| Command | Result | Notes |
| --- | --- | --- |
| `npm run typecheck` (`tsc --noEmit`) | **PASS** | 0 errors |
| `npm run lint` (`eslint .`) | **PASS** | 0 errors, 0 warnings |
| `npm run test` (`vitest run`) | **PASS** | 9 / 9 tests passed (catalog integrity, Hindi rendering + watermark, `HomePage` & `TemplatesPage` render checks, guest draft claiming, Ultimate plan lock, failed/cancelled orders lock, idempotent webhook deduplication, sanitized RSVP, refund entitlement revocation, URL/slug helpers, editor undo/redo) |
| `npm run build` (`tsc -b && vite build`) | **PASS** | Built cleanly in 5.41s (`dist/` generated with code-split vendor chunks) |

## Live Browser Visual QA (`http://localhost:5173`)
1. **Bug caught & fixed during visual QA:** Zustand v5 selector snapshot caching caused a blank screen on `/`, `/templates`, and `/categories` when `.filter()` ran directly inside `useAppStore(...)`. Fixed by memoizing filtered lists with `useMemo`, and added regression render tests in `src/test/app.test.tsx`.
2. **Improvements applied:** Localized event date formatting for Hindi mode (`रविवार, 14 फ़रवरी 2027`) in both live preview and Canvas 2D export; moved notification toast away from the editor bottom-right tip card.
3. **Final re-verification:**
   - `/` at `1440×900` & `390×844` — **PASS** (0 console errors, 0 horizontal overflow, all sections rendered cleanly)
   - `/templates` at `1440×900` — **PASS** (12 templates displayed, `Hindi Ready` filter narrowed accurately to 5 templates)
   - `/editor/royal-emerald-haveli` at `1440×900` & `390×844` — **PASS** (live Hindi Devanagari switch + localized Hindi date verified, mobile bottom toolbar fits cleanly with zero overflow)

## Manual Verification Needed After Connecting Live Keys
- Supabase Auth magic link & Google OAuth callback redirect
- Live Razorpay Test Mode checkout (`payment.captured`, `payment.failed`, `refund.processed`)
- Edge Function webhook signature verification against real Razorpay Dashboard payloads
- RLS cross-user isolation tests against a live Supabase PostgreSQL instance
