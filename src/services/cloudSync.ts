import { supabase, isSupabaseConfigured } from '@/services/supabase';
import type { Invitation } from '@/types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function toStableUuid(id: string): string {
  if (UUID_REGEX.test(id)) return id;
  const stripped = id.replace(/^[a-z]+_/, '');
  if (UUID_REGEX.test(stripped)) return stripped;
  return crypto.randomUUID();
}

/**
 * Ensures an invitation draft exists in public.invitations on Supabase
 * so server-side Edge Functions (create-order, verify-payment, create-download-url)
 * can verify ownership and grant entitlements against PostgreSQL.
 */
export async function upsertCloudInvitation(
  invitation: Invitation,
  userId: string,
): Promise<{ cloudId: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { cloudId: invitation.id };
  }

  // Ensure caller has a live Supabase Auth session
  const { data: sessionData } = await supabase.auth.getSession();
  const sessionUser = sessionData.session?.user;
  if (!sessionUser || sessionUser.id !== userId) {
    throw new Error('Your browser session expired or came from Local Preview Mode. Please sign out and sign in again with your email magic link.');
  }

  // Ensure matching profiles row exists (satisfies invitations_user_id_fkey)
  const { error: profileError } = await supabase.from('profiles').upsert(
    {
      id: sessionUser.id,
      email: sessionUser.email?.toLowerCase() ?? null,
      full_name:
        typeof sessionUser.user_metadata?.full_name === 'string'
          ? sessionUser.user_metadata.full_name
          : sessionUser.email?.split('@')[0] ?? 'Guest',
    },
    { onConflict: 'id', ignoreDuplicates: true },
  );
  if (profileError) {
    throw new Error(`Could not initialize user profile: ${profileError.message}`);
  }

  // Look up real DB template + active_version_id by slug
  const { data: tplRow, error: tplError } = await supabase
    .from('templates')
    .select('id, active_version_id')
    .eq('slug', invitation.templateSlug)
    .single();

  if (tplError || !tplRow) {
    throw new Error('Template not found in database. Please run supabase db push --remote --yes.');
  }

  if (!tplRow.active_version_id) {
    throw new Error('Template version not initialized yet. Please run supabase db push --remote --yes.');
  }

  const cloudId = toStableUuid(invitation.id);

  const { error: upsertError } = await supabase.from('invitations').upsert(
    {
      id: cloudId,
      user_id: userId,
      template_id: tplRow.id,
      template_version_id: tplRow.active_version_id,
      title: invitation.title,
      status: invitation.status,
      dimension: invitation.dimension,
      field_values: invitation.fieldValues,
      style_overrides: invitation.styleOverrides,
      schedule_items: invitation.scheduleItems,
    },
    { onConflict: 'id' },
  );

  if (upsertError) {
    throw new Error(`Could not sync invitation to database: ${upsertError.message}`);
  }

  return { cloudId };
}
