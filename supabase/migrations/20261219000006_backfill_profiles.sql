-- ============================================================
-- InviteCraft — Backfill Missing Profiles & Safe Self-Insert
-- Ensures existing auth.users always have a matching row in
-- public.profiles so invitations_user_id_fkey never fails.
-- ============================================================

insert into public.profiles (id, email, full_name, avatar_url)
select
  u.id,
  lower(u.email),
  coalesce(u.raw_user_meta_data ->> 'full_name', split_part(coalesce(u.email, 'guest'), '@', 1)),
  u.raw_user_meta_data ->> 'avatar_url'
from auth.users u
on conflict (id) do nothing;

-- Allow an authenticated user to create their own customer profile if missing
drop policy if exists "profiles_insert_own_customer" on public.profiles;
create policy "profiles_insert_own_customer" on public.profiles
  for insert
  with check (id = auth.uid() and role = 'customer');

grant insert on table public.profiles to authenticated;
