# InviteCraft — Database Schema & Storage

Schema migration: [20261219000001_initial_schema.sql](file:///c:/InviteCraft/supabase/migrations/20261219000001_initial_schema.sql)  
RLS & Storage migration: [20261219000002_rls_and_storage.sql](file:///c:/InviteCraft/supabase/migrations/20261219000002_rls_and_storage.sql)  
Seed data: [20261219000003_seed_data.sql](file:///c:/InviteCraft/supabase/migrations/20261219000003_seed_data.sql)

## Core Tables (18 normalized tables)
1. `profiles` — Mirrors `auth.users` with `role` (`customer` / `admin`), protected against privilege escalation.
2. `categories` — 15 celebration categories.
3. `plans` — Configurable server-authoritative pricing (`basic`, `premium`, `ultimate`).
4. `templates` — Marketplace metadata, languages, style, featured/published flags, active version FK.
5. `template_versions` — Versioned JSONB layout definitions & sample text.
6. `template_assets` — Public artwork asset references.
7. `invitations` — Customer drafts & purchased designs (locks `template_version_id` on purchase).
8. `invitation_assets` — Private customer uploads & generated exports metadata.
9. `published_invitations` — Public snapshot with unguessable `slug`, optional `password_hash`, and `is_published`.
10. `orders` — Server-created authoritative order ledger.
11. `payments` — Verified Razorpay payment records.
12. `payment_events` — Idempotent webhook log (`provider_event_id` unique).
13. `invitation_entitlements` — Active capability flags unlocked atomically via `fulfill_verified_order`.
14. `rsvp_responses` — Guest RSVPs linked to `published_invitations`.
15. `favorites` — Customer template shortlists.
16. `download_history` — Export audit log.
17. `audit_logs` — Security & fulfillment events.
18. `application_settings` — Public & admin configuration flags.

## Storage Buckets
- `template-assets` (public read, admin write)
- `customer-uploads` (private, owner folder prefix `{auth.uid()}/{invitation_id}/...`)
- `generated-exports` (private, signed URLs issued only via entitlement-verified Edge Function)
