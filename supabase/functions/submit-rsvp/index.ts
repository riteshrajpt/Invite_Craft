import { getCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import { createServiceClient } from '../_shared/supabase.ts';

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[<>]/g, '').trim().slice(0, maxLen);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: getCorsHeaders(req) });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405, req);
  }

  try {
    const body = await req.json().catch(() => null);
    const slug = sanitizeText(body?.slug, 80);
    const guestName = sanitizeText(body?.guest_name, 120);
    const guestPhone = sanitizeText(body?.guest_phone, 24);
    const guestEmail = sanitizeText(body?.guest_email, 160);
    const attendanceStatus = body?.attendance_status;
    const guestCount = Math.min(20, Math.max(1, Number.parseInt(String(body?.guest_count ?? 1), 10) || 1));
    const dietaryNote = sanitizeText(body?.dietary_note, 200);
    const message = sanitizeText(body?.message, 500);

    if (!slug || !guestName || !['attending', 'declined', 'maybe'].includes(attendanceStatus)) {
      return jsonResponse({ error: 'Please provide your name and attendance status' }, 400, req);
    }

    const supabase = createServiceClient();

    const { data: published, error: pubError } = await supabase
      .from('published_invitations')
      .select('id, invitation_id, allow_rsvp, is_published')
      .eq('slug', slug)
      .eq('is_published', true)
      .single();

    if (pubError || !published || !published.allow_rsvp) {
      return jsonResponse({ error: 'RSVP is not open for this invitation' }, 404, req);
    }

    const { data: saved, error: insertError } = await supabase
      .from('rsvp_responses')
      .insert({
        published_invitation_id: published.id,
        invitation_id: published.invitation_id,
        guest_name: guestName,
        guest_phone: guestPhone || null,
        guest_email: guestEmail || null,
        attendance_status: attendanceStatus,
        guest_count: guestCount,
        dietary_note: dietaryNote || null,
        message: message || null,
      })
      .select('id, guest_name, attendance_status, guest_count, created_at')
      .single();

    if (insertError) {
      return jsonResponse({ error: 'Could not save RSVP' }, 500, req);
    }

    return jsonResponse({ success: true, rsvp: saved }, 201, req);
  } catch (err) {
    console.error('submit-rsvp error:', err);
    return jsonResponse({ error: 'Internal server error' }, 500, req);
  }
});
