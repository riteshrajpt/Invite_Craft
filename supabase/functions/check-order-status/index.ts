import { getCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import { authenticateRequest, createServiceClient } from '../_shared/supabase.ts';
import { getRazorpayAuthHeader } from '../_shared/razorpay.ts';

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
    const orderId = typeof body?.order_id === 'string' ? body.order_id : '';
    if (!orderId) {
      return jsonResponse({ error: 'Missing order_id' }, 400, req);
    }

    const supabase = createServiceClient();

    // 1. Verify order belongs to authenticated caller
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('id, user_id, invitation_id, razorpay_order_id, amount_paise, currency, status')
      .eq('id', orderId)
      .eq('user_id', user.id)
      .single();

    if (orderError || !order) {
      return jsonResponse({ error: 'Order not found' }, 404, req);
    }

    // Already marked paid by webhook or verify-payment
    if (order.status === 'paid') {
      const { data: entitlement } = await supabase
        .from('invitation_entitlements')
        .select('*')
        .eq('invitation_id', order.invitation_id)
        .eq('is_active', true)
        .maybeSingle();

      return jsonResponse({ paid: true, status: 'paid', order_id: order.id, entitlement }, 200, req);
    }

    if (!order.razorpay_order_id) {
      return jsonResponse({ paid: false, status: order.status }, 200, req);
    }

    // 2. Ask Razorpay directly for all payments on this order
    const rzpRes = await fetch(
      `https://api.razorpay.com/v1/orders/${encodeURIComponent(order.razorpay_order_id)}/payments`,
      { headers: { Authorization: getRazorpayAuthHeader() } },
    );

    if (!rzpRes.ok) {
      return jsonResponse({ paid: false, status: order.status, gateway_error: true }, 200, req);
    }

    const rzpData = await rzpRes.json();
    const items: Array<Record<string, unknown>> = Array.isArray(rzpData?.items) ? rzpData.items : [];

    // Find a captured or authorized payment matching the exact order amount & currency
    const matching = items.find(
      (p) =>
        ['captured', 'authorized'].includes(String(p.status)) &&
        Number(p.amount) === order.amount_paise &&
        String(p.currency).toUpperCase() === order.currency.toUpperCase(),
    );

    if (!matching || typeof matching.id !== 'string') {
      const failed = items.find((p) => p.status === 'failed');
      return jsonResponse(
        {
          paid: false,
          status: failed ? 'failed' : order.status,
          error_description: typeof failed?.error_description === 'string' ? failed.error_description : null,
        },
        200,
        req,
      );
    }

    // 3. Fulfill atomically via DB RPC (idempotent)
    const { data: entitlement, error: fulfillError } = await supabase.rpc('fulfill_verified_order', {
      p_order_id: order.id,
      p_razorpay_order_id: order.razorpay_order_id,
      p_razorpay_payment_id: matching.id,
      p_razorpay_signature: 'server_order_poll',
      p_amount_paise: Number(matching.amount),
      p_currency: String(matching.currency),
      p_method: typeof matching.method === 'string' ? matching.method : 'upi',
      p_raw_response: matching,
    });

    if (fulfillError) {
      console.error('check-order-status fulfill failed:', fulfillError);
      return jsonResponse({ error: 'Fulfillment failed' }, 500, req);
    }

    return jsonResponse(
      {
        paid: true,
        status: 'paid',
        order_id: order.id,
        razorpay_payment_id: matching.id,
        entitlement,
      },
      200,
      req,
    );
  } catch (err) {
    console.error('check-order-status error:', err);
    return jsonResponse({ error: 'Internal server error' }, 500, req);
  }
});
