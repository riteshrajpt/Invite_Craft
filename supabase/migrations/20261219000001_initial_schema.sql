-- ============================================================
-- InviteCraft — Initial Database Schema Migration
-- Normalized PostgreSQL schema with UUIDs, constraints, indexes,
-- audit triggers, and atomic payment fulfillment RPC.
-- ============================================================

create extension if not exists "pgcrypto";

-- ------------------------------------------------------------
-- Utility: updated_at trigger
-- ------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ------------------------------------------------------------
-- 1. profiles (mirrors auth.users)
-- ------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  phone text,
  avatar_url text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  preferred_language text not null default 'en' check (preferred_language in ('en', 'hi', 'en-hi')),
  marketing_opt_in boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create unique index if not exists idx_profiles_email_lower on public.profiles (lower(email)) where email is not null;

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

-- Auto-create profile when a user signs up via Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, 'guest'), '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper: check if caller is an admin (server-side authoritative)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ------------------------------------------------------------
-- 2. categories
-- ------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  icon text,
  accent_color text default '#233C34',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_categories_updated_at
  before update on public.categories
  for each row execute function public.handle_updated_at();

-- ------------------------------------------------------------
-- 3. plans (configurable server-authoritative pricing)
-- ------------------------------------------------------------
create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code in ('basic', 'premium', 'ultimate')),
  name text not null,
  tagline text not null,
  price_paise integer not null check (price_paise >= 0),
  currency text not null default 'INR',
  features jsonb not null default '[]'::jsonb,
  entitlements jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  is_future boolean not null default false,
  is_featured boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_plans_updated_at
  before update on public.plans
  for each row execute function public.handle_updated_at();

-- ------------------------------------------------------------
-- 4. templates
-- ------------------------------------------------------------
create table if not exists public.templates (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  subtitle text,
  category_id uuid not null references public.categories (id) on delete restrict,
  style text not null check (
    style in (
      'minimal',
      'royal',
      'traditional_indian',
      'modern',
      'floral',
      'luxury',
      'cartoon',
      'rustic',
      'festive'
    )
  ),
  supported_languages text[] not null default array['en'],
  default_plan_code text not null default 'basic' references public.plans (code),
  base_price_paise integer not null default 9900 check (base_price_paise >= 0),
  currency text not null default 'INR',
  thumbnail_url text,
  preview_url text,
  supported_dimensions jsonb not null default '["1080x1920","1080x1350"]'::jsonb,
  editable_features jsonb not null default '[]'::jsonb,
  tags text[] not null default '{}',
  is_featured boolean not null default false,
  is_published boolean not null default true,
  active_version_id uuid,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_templates_category on public.templates (category_id);
create index if not exists idx_templates_style on public.templates (style);
create index if not exists idx_templates_published on public.templates (is_published, is_featured);

create trigger trg_templates_updated_at
  before update on public.templates
  for each row execute function public.handle_updated_at();

-- ------------------------------------------------------------
-- 5. template_versions (versioned structured JSON definitions)
-- ------------------------------------------------------------
create table if not exists public.template_versions (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.templates (id) on delete cascade,
  version_number integer not null check (version_number >= 1),
  definition jsonb not null,
  sample_data jsonb not null default '{}'::jsonb,
  change_notes text,
  is_published boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  unique (template_id, version_number)
);

alter table public.templates
  add constraint fk_templates_active_version
  foreign key (active_version_id) references public.template_versions (id)
  on delete set null;

-- ------------------------------------------------------------
-- 6. template_assets (public artwork references)
-- ------------------------------------------------------------
create table if not exists public.template_assets (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.templates (id) on delete cascade,
  asset_type text not null check (asset_type in ('thumbnail', 'preview', 'background', 'ornament', 'font')),
  storage_path text not null,
  public_url text,
  mime_type text not null,
  width integer,
  height integer,
  size_bytes integer,
  created_at timestamptz not null default timezone('utc', now())
);

-- ------------------------------------------------------------
-- 7. invitations (customer drafts & personalized designs)
-- ------------------------------------------------------------
create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  template_id uuid not null references public.templates (id) on delete restrict,
  template_version_id uuid not null references public.template_versions (id) on delete restrict,
  title text not null,
  status text not null default 'draft' check (status in ('draft', 'purchased', 'published', 'archived')),
  dimension text not null default '1080x1920' check (dimension in ('1080x1920', '1080x1350')),
  field_values jsonb not null default '{}'::jsonb,
  style_overrides jsonb not null default '{}'::jsonb,
  schedule_items jsonb not null default '[]'::jsonb,
  gallery_paths text[] not null default '{}',
  is_locked_template_version boolean not null default false,
  last_edited_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_invitations_user on public.invitations (user_id, updated_at desc);
create index if not exists idx_invitations_template on public.invitations (template_id);

create trigger trg_invitations_updated_at
  before update on public.invitations
  for each row execute function public.handle_updated_at();

-- ------------------------------------------------------------
-- 8. invitation_assets (private customer uploads & exports)
-- ------------------------------------------------------------
create table if not exists public.invitation_assets (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  bucket text not null check (bucket in ('customer-uploads', 'generated-exports')),
  storage_path text not null unique,
  asset_role text not null check (asset_role in ('photo', 'gallery', 'export_png', 'export_jpg', 'music')),
  mime_type text not null,
  size_bytes integer not null check (size_bytes > 0),
  width integer,
  height integer,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_invitation_assets_invitation on public.invitation_assets (invitation_id);

-- ------------------------------------------------------------
-- 9. published_invitations (public mobile invitation websites)
-- ------------------------------------------------------------
create table if not exists public.published_invitations (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null unique references public.invitations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  slug text not null unique,
  is_published boolean not null default false,
  password_hash text,
  theme_config jsonb not null default '{}'::jsonb,
  public_snapshot jsonb not null default '{}'::jsonb,
  allow_rsvp boolean not null default true,
  allow_music boolean not null default false,
  music_track text,
  view_count integer not null default 0,
  published_at timestamptz,
  unpublished_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_published_invitations_slug on public.published_invitations (slug);

create trigger trg_published_invitations_updated_at
  before update on public.published_invitations
  for each row execute function public.handle_updated_at();

-- ------------------------------------------------------------
-- 10. orders (internal authoritative order ledger)
-- ------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid not null references public.profiles (id) on delete cascade,
  invitation_id uuid not null references public.invitations (id) on delete restrict,
  plan_id uuid not null references public.plans (id) on delete restrict,
  plan_code text not null,
  amount_paise integer not null check (amount_paise > 0),
  currency text not null default 'INR',
  status text not null default 'pending' check (
    status in ('pending', 'authorized', 'paid', 'failed', 'cancelled', 'refunded')
  ),
  razorpay_order_id text unique,
  receipt_url text,
  metadata jsonb not null default '{}'::jsonb,
  paid_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_orders_user on public.orders (user_id, created_at desc);
create index if not exists idx_orders_status on public.orders (status);
create index if not exists idx_orders_invitation on public.orders (invitation_id);

create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function public.handle_updated_at();

-- ------------------------------------------------------------
-- 11. payments (Razorpay payment attempts)
-- ------------------------------------------------------------
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  razorpay_order_id text not null,
  razorpay_payment_id text not null unique,
  razorpay_signature text,
  amount_paise integer not null check (amount_paise > 0),
  currency text not null default 'INR',
  method text,
  status text not null check (status in ('created', 'authorized', 'captured', 'failed', 'refunded')),
  error_code text,
  error_description text,
  raw_response jsonb not null default '{}'::jsonb,
  verified_at timestamptz,
  refunded_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_payments_order on public.payments (order_id);
create index if not exists idx_payments_user on public.payments (user_id);

create trigger trg_payments_updated_at
  before update on public.payments
  for each row execute function public.handle_updated_at();

-- ------------------------------------------------------------
-- 12. payment_events (idempotent webhook log)
-- ------------------------------------------------------------
create table if not exists public.payment_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'razorpay',
  provider_event_id text not null unique,
  event_type text not null,
  razorpay_order_id text,
  razorpay_payment_id text,
  signature_verified boolean not null default false,
  processed boolean not null default false,
  payload jsonb not null,
  processing_error text,
  received_at timestamptz not null default timezone('utc', now()),
  processed_at timestamptz
);

create index if not exists idx_payment_events_order on public.payment_events (razorpay_order_id);

-- ------------------------------------------------------------
-- 13. invitation_entitlements (unlocked capabilities per invitation)
-- ------------------------------------------------------------
create table if not exists public.invitation_entitlements (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null unique references public.invitations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  order_id uuid not null references public.orders (id) on delete restrict,
  plan_code text not null,
  can_export_hd boolean not null default true,
  can_remove_watermark boolean not null default true,
  can_publish_website boolean not null default false,
  can_use_rsvp boolean not null default false,
  can_use_gallery boolean not null default false,
  can_use_countdown boolean not null default false,
  can_use_maps boolean not null default false,
  can_export_video boolean not null default false,
  is_active boolean not null default true,
  granted_at timestamptz not null default timezone('utc', now()),
  revoked_at timestamptz,
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_entitlements_updated_at
  before update on public.invitation_entitlements
  for each row execute function public.handle_updated_at();

create or replace function public.has_invitation_entitlement(p_invitation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.invitation_entitlements e
    where e.invitation_id = p_invitation_id
      and e.user_id = auth.uid()
      and e.is_active = true
      and e.can_export_hd = true
  );
$$;

-- ------------------------------------------------------------
-- 14. rsvp_responses
-- ------------------------------------------------------------
create table if not exists public.rsvp_responses (
  id uuid primary key default gen_random_uuid(),
  published_invitation_id uuid not null references public.published_invitations (id) on delete cascade,
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  guest_name text not null check (char_length(guest_name) between 1 and 120),
  guest_phone text,
  guest_email text,
  attendance_status text not null check (attendance_status in ('attending', 'declined', 'maybe')),
  guest_count integer not null default 1 check (guest_count between 1 and 20),
  dietary_note text,
  message text check (char_length(coalesce(message, '')) <= 500),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_rsvp_published on public.rsvp_responses (published_invitation_id, created_at desc);

-- ------------------------------------------------------------
-- 15. favorites
-- ------------------------------------------------------------
create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  template_id uuid not null references public.templates (id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  unique (user_id, template_id)
);

-- ------------------------------------------------------------
-- 16. download_history
-- ------------------------------------------------------------
create table if not exists public.download_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  format text not null check (format in ('png', 'jpg')),
  dimension text not null check (dimension in ('1080x1920', '1080x1350')),
  storage_path text,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_download_history_user on public.download_history (user_id, created_at desc);

-- ------------------------------------------------------------
-- 17. audit_logs
-- ------------------------------------------------------------
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_audit_logs_created on public.audit_logs (created_at desc);

-- ------------------------------------------------------------
-- 18. application_settings
-- ------------------------------------------------------------
create table if not exists public.application_settings (
  key text primary key,
  value jsonb not null,
  description text,
  is_public boolean not null default false,
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default timezone('utc', now())
);

-- ------------------------------------------------------------
-- Atomic payment fulfillment RPC (service_role only)
-- Idempotently marks order paid, records payment, locks template
-- version, and grants plan entitlements in one transaction.
-- ------------------------------------------------------------
create or replace function public.fulfill_verified_order(
  p_order_id uuid,
  p_razorpay_order_id text,
  p_razorpay_payment_id text,
  p_razorpay_signature text,
  p_amount_paise integer,
  p_currency text,
  p_method text,
  p_raw_response jsonb
)
returns public.invitation_entitlements
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_plan public.plans%rowtype;
  v_entitlement public.invitation_entitlements%rowtype;
begin
  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'Order not found';
  end if;

  if v_order.razorpay_order_id is distinct from p_razorpay_order_id then
    raise exception 'Razorpay order ID mismatch';
  end if;

  if v_order.amount_paise <> p_amount_paise or upper(v_order.currency) <> upper(p_currency) then
    raise exception 'Payment amount or currency mismatch';
  end if;

  -- Idempotent return if already fulfilled
  if v_order.status = 'paid' then
    select * into v_entitlement
    from public.invitation_entitlements
    where invitation_id = v_order.invitation_id;
    if found then
      return v_entitlement;
    end if;
  end if;

  select * into v_plan from public.plans where id = v_order.plan_id;

  insert into public.payments (
    order_id, user_id, razorpay_order_id, razorpay_payment_id,
    razorpay_signature, amount_paise, currency, method, status,
    raw_response, verified_at
  ) values (
    v_order.id, v_order.user_id, p_razorpay_order_id, p_razorpay_payment_id,
    p_razorpay_signature, p_amount_paise, upper(p_currency), p_method, 'captured',
    coalesce(p_raw_response, '{}'::jsonb), timezone('utc', now())
  )
  on conflict (razorpay_payment_id) do update
  set status = 'captured',
      method = coalesce(excluded.method, public.payments.method),
      verified_at = timezone('utc', now()),
      raw_response = excluded.raw_response;

  update public.orders
  set status = 'paid',
      paid_at = coalesce(paid_at, timezone('utc', now()))
  where id = v_order.id;

  update public.invitations
  set status = case when status = 'published' then 'published' else 'purchased' end,
      is_locked_template_version = true
  where id = v_order.invitation_id;

  insert into public.invitation_entitlements (
    invitation_id, user_id, order_id, plan_code,
    can_export_hd, can_remove_watermark, can_publish_website,
    can_use_rsvp, can_use_gallery, can_use_countdown, can_use_maps,
    can_export_video, is_active
  ) values (
    v_order.invitation_id,
    v_order.user_id,
    v_order.id,
    v_plan.code,
    coalesce((v_plan.entitlements ->> 'can_export_hd')::boolean, true),
    coalesce((v_plan.entitlements ->> 'can_remove_watermark')::boolean, true),
    coalesce((v_plan.entitlements ->> 'can_publish_website')::boolean, false),
    coalesce((v_plan.entitlements ->> 'can_use_rsvp')::boolean, false),
    coalesce((v_plan.entitlements ->> 'can_use_gallery')::boolean, false),
    coalesce((v_plan.entitlements ->> 'can_use_countdown')::boolean, false),
    coalesce((v_plan.entitlements ->> 'can_use_maps')::boolean, false),
    coalesce((v_plan.entitlements ->> 'can_export_video')::boolean, false),
    true
  )
  on conflict (invitation_id) do update
  set order_id = excluded.order_id,
      plan_code = excluded.plan_code,
      can_export_hd = excluded.can_export_hd,
      can_remove_watermark = excluded.can_remove_watermark,
      can_publish_website = excluded.can_publish_website or public.invitation_entitlements.can_publish_website,
      can_use_rsvp = excluded.can_use_rsvp or public.invitation_entitlements.can_use_rsvp,
      can_use_gallery = excluded.can_use_gallery or public.invitation_entitlements.can_use_gallery,
      can_use_countdown = excluded.can_use_countdown or public.invitation_entitlements.can_use_countdown,
      can_use_maps = excluded.can_use_maps or public.invitation_entitlements.can_use_maps,
      is_active = true,
      revoked_at = null
  returning * into v_entitlement;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
  values (
    v_order.user_id,
    'order.fulfilled',
    'order',
    v_order.id::text,
    jsonb_build_object(
      'razorpay_order_id', p_razorpay_order_id,
      'razorpay_payment_id', p_razorpay_payment_id,
      'plan_code', v_plan.code,
      'amount_paise', p_amount_paise
    )
  );

  return v_entitlement;
end;
$$;

revoke all on function public.fulfill_verified_order(uuid, text, text, text, integer, text, text, jsonb) from public;
grant execute on function public.fulfill_verified_order(uuid, text, text, text, integer, text, text, jsonb) to service_role;
