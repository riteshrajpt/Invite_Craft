-- ============================================================
-- InviteCraft — Row Level Security Policies & Storage Buckets
-- ============================================================

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.plans enable row level security;
alter table public.templates enable row level security;
alter table public.template_versions enable row level security;
alter table public.template_assets enable row level security;
alter table public.invitations enable row level security;
alter table public.invitation_assets enable row level security;
alter table public.published_invitations enable row level security;
alter table public.orders enable row level security;
alter table public.payments enable row level security;
alter table public.payment_events enable row level security;
alter table public.invitation_entitlements enable row level security;
alter table public.rsvp_responses enable row level security;
alter table public.favorites enable row level security;
alter table public.download_history enable row level security;
alter table public.audit_logs enable row level security;
alter table public.application_settings enable row level security;

-- profiles
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

create policy "profiles_update_own_safe" on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));

create policy "profiles_admin_all" on public.profiles
  for all using (public.is_admin()) with check (public.is_admin());

-- categories
create policy "categories_public_read" on public.categories
  for select using (is_active = true or public.is_admin());

create policy "categories_admin_write" on public.categories
  for all using (public.is_admin()) with check (public.is_admin());

-- plans
create policy "plans_public_read" on public.plans
  for select using (true);

create policy "plans_admin_write" on public.plans
  for all using (public.is_admin()) with check (public.is_admin());

-- templates
create policy "templates_public_read_published" on public.templates
  for select using (is_published = true or public.is_admin());

create policy "templates_admin_write" on public.templates
  for all using (public.is_admin()) with check (public.is_admin());

-- template_versions
create policy "template_versions_read_published" on public.template_versions
  for select using (is_published = true or public.is_admin());

create policy "template_versions_admin_write" on public.template_versions
  for all using (public.is_admin()) with check (public.is_admin());

-- template_assets
create policy "template_assets_public_read" on public.template_assets
  for select using (true);

create policy "template_assets_admin_write" on public.template_assets
  for all using (public.is_admin()) with check (public.is_admin());

-- invitations
create policy "invitations_owner_select" on public.invitations
  for select using (user_id = auth.uid() or public.is_admin());

create policy "invitations_owner_insert" on public.invitations
  for insert with check (user_id = auth.uid());

create policy "invitations_owner_update" on public.invitations
  for update using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "invitations_owner_delete" on public.invitations
  for delete using (user_id = auth.uid() or public.is_admin());

-- invitation_assets
create policy "invitation_assets_owner_select" on public.invitation_assets
  for select using (user_id = auth.uid() or public.is_admin());

create policy "invitation_assets_owner_insert" on public.invitation_assets
  for insert with check (user_id = auth.uid());

create policy "invitation_assets_owner_delete" on public.invitation_assets
  for delete using (user_id = auth.uid() or public.is_admin());

-- published_invitations
-- Public can ONLY read published snapshots (never private user/order fields).
create policy "published_invitations_public_read" on public.published_invitations
  for select using (is_published = true or user_id = auth.uid() or public.is_admin());

create policy "published_invitations_owner_insert" on public.published_invitations
  for insert with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.invitation_entitlements e
      where e.invitation_id = published_invitations.invitation_id
        and e.user_id = auth.uid()
        and e.is_active = true
        and e.can_publish_website = true
    )
  );

create policy "published_invitations_owner_update" on public.published_invitations
  for update using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "published_invitations_owner_delete" on public.published_invitations
  for delete using (user_id = auth.uid() or public.is_admin());

-- orders (read-only for owner; created & updated only by Edge Functions / service_role)
create policy "orders_owner_select" on public.orders
  for select using (user_id = auth.uid() or public.is_admin());

create policy "orders_admin_update" on public.orders
  for update using (public.is_admin()) with check (public.is_admin());

-- payments (read-only for owner; mutated only by service_role)
create policy "payments_owner_select" on public.payments
  for select using (user_id = auth.uid() or public.is_admin());

-- payment_events (admin & service_role only)
create policy "payment_events_admin_select" on public.payment_events
  for select using (public.is_admin());

-- invitation_entitlements (read-only for owner; mutated only by service_role)
create policy "entitlements_owner_select" on public.invitation_entitlements
  for select using (user_id = auth.uid() or public.is_admin());

-- rsvp_responses (owner & admin can read; insert goes through submit-rsvp Edge Function)
create policy "rsvp_owner_select" on public.rsvp_responses
  for select using (
    exists (
      select 1 from public.invitations i
      where i.id = rsvp_responses.invitation_id and i.user_id = auth.uid()
    ) or public.is_admin()
  );

create policy "rsvp_owner_delete" on public.rsvp_responses
  for delete using (
    exists (
      select 1 from public.invitations i
      where i.id = rsvp_responses.invitation_id and i.user_id = auth.uid()
    ) or public.is_admin()
  );

-- favorites
create policy "favorites_owner_all" on public.favorites
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- download_history
create policy "download_history_owner_select" on public.download_history
  for select using (user_id = auth.uid() or public.is_admin());

-- audit_logs (admin read-only)
create policy "audit_logs_admin_select" on public.audit_logs
  for select using (public.is_admin());

-- application_settings
create policy "settings_public_read" on public.application_settings
  for select using (is_public = true or public.is_admin());

create policy "settings_admin_write" on public.application_settings
  for all using (public.is_admin()) with check (public.is_admin());

-- ------------------------------------------------------------
-- Storage Buckets
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('template-assets', 'template-assets', true, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']),
  ('customer-uploads', 'customer-uploads', false, 6291456, array['image/png', 'image/jpeg', 'image/webp']),
  ('generated-exports', 'generated-exports', false, 15728640, array['image/png', 'image/jpeg'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- template-assets: public read, admin write
create policy "template_assets_bucket_read" on storage.objects
  for select using (bucket_id = 'template-assets');

create policy "template_assets_bucket_admin_write" on storage.objects
  for insert with check (bucket_id = 'template-assets' and public.is_admin());

create policy "template_assets_bucket_admin_delete" on storage.objects
  for delete using (bucket_id = 'template-assets' and public.is_admin());

-- customer-uploads: owner folder `{auth.uid()}/{invitation_id}/...`
create policy "customer_uploads_owner_select" on storage.objects
  for select using (
    bucket_id = 'customer-uploads'
    and (auth.uid()::text = (storage.foldername(name))[1] or public.is_admin())
  );

create policy "customer_uploads_owner_insert" on storage.objects
  for insert with check (
    bucket_id = 'customer-uploads'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "customer_uploads_owner_delete" on storage.objects
  for delete using (
    bucket_id = 'customer-uploads'
    and (auth.uid()::text = (storage.foldername(name))[1] or public.is_admin())
  );

-- generated-exports: private, signed URLs generated only by entitlement-verified Edge Function
create policy "generated_exports_admin_select" on storage.objects
  for select using (bucket_id = 'generated-exports' and public.is_admin());
