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

    const body = await req.json().catch(() => null);
    const invitationId = typeof body?.invitation_id === 'string' ? body.invitation_id : '';
    const format = body?.format === 'jpg' ? 'jpg' : 'png';
    const dimension = body?.dimension === '1080x1350' ? '1080x1350' : '1080x1920';
    const storagePath = typeof body?.storage_path === 'string' ? body.storage_path : null;

    if (!invitationId) {
      return jsonResponse({ error: 'Missing invitation_id' }, 400, req);
    }

    const supabase = createServiceClient();

    // Enforce entitlement check server-side
    const { data: entitlement } = await supabase
      .from('invitation_entitlements')
      .select('id, can_export_hd, can_remove_watermark, is_active')
      .eq('invitation_id', invitationId)
      .eq('user_id', user.id)
      .eq('is_active', true)
      .single();

    if (!entitlement || !entitlement.can_export_hd) {
      return jsonResponse({ error: 'Active paid entitlement required for watermark-free HD download' }, 403, req);
    }

    let signedUrl: string | null = null;
    if (storagePath) {
      // Ensure path is strictly within caller's own prefix
      if (!storagePath.startsWith(`${user.id}/${invitationId}/`)) {
        return jsonResponse({ error: 'Forbidden asset path' }, 403, req);
      }
      const { data: signed, error } = await supabase.storage
        .from('generated-exports')
        .createSignedUrl(storagePath, 120);

      if (error) {
        return jsonResponse({ error: 'Could not issue signed URL' }, 500, req);
      }
      signedUrl = signed.signedUrl;
    }

    await supabase.from('download_history').insert({
      user_id: user.id,
      invitation_id: invitationId,
      format,
      dimension,
      storage_path: storagePath,
    });

    return jsonResponse(
      { authorized: true, watermark_free: entitlement.can_remove_watermark, signed_url: signedUrl },
      200,
      req,
    );
  } catch (err) {
    console.error('create-download-url error:', err);
    return jsonResponse({ error: 'Internal server error' }, 500, req);
  }
});
