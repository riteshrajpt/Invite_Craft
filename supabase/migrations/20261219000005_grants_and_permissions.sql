-- ============================================================
-- InviteCraft — Least-Privilege Schema & Table Grants
-- RLS policies enforce row-level ownership & admin role checks.
-- These grants allow PostgREST (`anon` / `authenticated`) to reach
-- the RLS layer instead of failing with 42501 permission denied.
-- ============================================================

grant usage on schema public to anon, authenticated, service_role;

-- Public catalog & published snapshot reads for anonymous visitors
grant select on table
  public.categories,
  public.plans,
  public.templates,
  public.template_versions,
  public.template_assets,
  public.published_invitations,
  public.application_settings
to anon;

-- Authenticated user privileges (row access strictly filtered by RLS)
grant select, insert, update, delete on table
  public.categories,
  public.plans,
  public.templates,
  public.template_versions,
  public.template_assets,
  public.application_settings
to authenticated;

grant select, update on table public.profiles to authenticated;

grant select, insert, update, delete on table
  public.invitations,
  public.invitation_assets,
  public.published_invitations,
  public.favorites
to authenticated;

grant select, delete on table public.rsvp_responses to authenticated;

-- Financial & audit tables: read-only for authenticated (written by Edge Functions / service_role)
grant select on table
  public.orders,
  public.payments,
  public.payment_events,
  public.invitation_entitlements,
  public.download_history,
  public.audit_logs
to authenticated;

-- Allow admin role update on orders (restricted by orders_admin_update RLS policy)
grant update on table public.orders to authenticated;

-- Ensure service_role retains full access for Edge Functions
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

-- Expose safe helper functions to authenticated/anon RLS checks
grant execute on function public.is_admin() to anon, authenticated, service_role;
grant execute on function public.has_invitation_entitlement(uuid) to authenticated, service_role;
