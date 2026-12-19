-- ============================================================
-- InviteCraft — Seed Template Version 1 for all 12 Templates
-- Links templates.active_version_id so customer invitations
-- satisfy the NOT NULL template_version_id foreign key.
-- ============================================================

insert into public.template_versions (
  template_id,
  version_number,
  definition,
  sample_data,
  change_notes,
  is_published
)
select
  t.id,
  1,
  jsonb_build_object(
    'schemaVersion', 1,
    'artworkKind', t.slug,
    'supportedDimensions', t.supported_dimensions
  ),
  jsonb_build_object(
    'name', t.name,
    'subtitle', t.subtitle
  ),
  'Initial published version',
  true
from public.templates t
on conflict (template_id, version_number) do update
set is_published = true;

update public.templates t
set active_version_id = tv.id
from public.template_versions tv
where tv.template_id = t.id
  and tv.version_number = 1
  and t.active_version_id is null;
