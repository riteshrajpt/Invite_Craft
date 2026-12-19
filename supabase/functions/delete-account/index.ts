import { getCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import { authenticateRequest, createServiceClient } from '../_shared/supabase.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: getCorsHeaders(req) });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405, req);
  }

  try {
    const user = await authenticateRequest(req);
    if (!user) {
      return jsonResponse({ error: 'Unauthorized' }, 401, req);
    }

    const supabase = createServiceClient();

    // Remove user's uploaded objects before cascading account deletion
    for (const bucket of ['customer-uploads', 'generated-exports']) {
      const { data: files } = await supabase.storage.from(bucket).list(user.id, { limit: 100 });
      if (files && files.length > 0) {
        const paths = files.map((f) => `${user.id}/${f.name}`);
        await supabase.storage.from(bucket).remove(paths);
      }
    }

    await supabase.from('audit_logs').insert({
      actor_id: null,
      action: 'account.deleted',
      entity_type: 'user',
      entity_id: user.id,
      details: { deleted_at: new Date().toISOString() },
    });

    const { error } = await supabase.auth.admin.deleteUser(user.id);
    if (error) {
      return jsonResponse({ error: 'Account deletion failed' }, 500, req);
    }

    return jsonResponse({ deleted: true }, 200, req);
  } catch (err) {
    console.error('delete-account error:', err);
    return jsonResponse({ error: 'Internal server error' }, 500, req);
  }
});
