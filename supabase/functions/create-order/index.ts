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
    const invitationId = typeof body?.invitation_id === 'string' ? body.invitation_id : '';
    const planCode = typeof body?.plan_code === 'string' ? body.plan_code : '';

    if (!invitationId || !['basic', 'premium'].includes(planCode)) {
      return jsonResponse({ error: 'Invalid invitation or plan selection' }, 400, req);
    }

    const supabase = createServiceClient();

    // 1. Verify invitation ownership
    const { data: invitation, error: invError } = await supabase
      .from('invitations')
      .select('id, user_id, title')
      .eq('id', invitationId)
      .eq('user_id', user.id)
      .single();

    if (invError || !invitation) {
      return jsonResponse({ error: 'Invitation not found' }, 404, req);
    }

    // 2. Fetch authoritative server-side plan price (never trust client price)
    const { data: plan, error: planError } = await supabase
      .from('plans')
      .select('id, code, name, price_paise, currency, is_active, is_future')
      .eq('code', planCode)
      .single();

    if (planError || !plan || !plan.is_active || plan.is_future) {
      return jsonResponse({ error: 'Selected plan is not available for purchase' }, 400, req);
    }

    const orderNumber = `IC-${Date.now().toString(36).toUpperCase()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;

    // 3. Create internal pending order first
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        order_number: orderNumber,
        user_id: user.id,
        invitation_id: invitation.id,
        plan_id: plan.id,
        plan_code: plan.code,
        amount_paise: plan.price_paise,
        currency: plan.currency,
        status: 'pending',
        metadata: { invitation_title: invitation.title },
      })
      .select('id, order_number, amount_paise, currency')
      .single();

    if (orderError || !order) {
      return jsonResponse({ error: 'Failed to create order record' }, 500, req);
    }

    // 4. Create Razorpay order using server credentials
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: getRazorpayAuthHeader(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: order.amount_paise,
        currency: order.currency,
        receipt: order.order_number,
        notes: {
          order_id: order.id,
          invitation_id: invitation.id,
          plan_code: plan.code,
          user_id: user.id,
        },
      }),
    });

    if (!rzpRes.ok) {
      const errText = await rzpRes.text();
      console.error('Razorpay order creation failed:', errText);
      await supabase.from('orders').update({ status: 'failed' }).eq('id', order.id);
      return jsonResponse({ error: 'Payment gateway could not create order' }, 502, req);
    }

    const rzpOrder = await rzpRes.json();

    await supabase
      .from('orders')
      .update({ razorpay_order_id: rzpOrder.id })
      .eq('id', order.id);

    return jsonResponse(
      {
        order_id: order.id,
        order_number: order.order_number,
        razorpay_order_id: rzpOrder.id,
        amount_paise: order.amount_paise,
        currency: order.currency,
        key_id: Deno.env.get('RAZORPAY_KEY_ID'),
        plan_name: plan.name,
      },
      200,
      req,
    );
  } catch (err) {
    console.error('create-order error:', err);
    return jsonResponse({ error: 'Internal server error' }, 500, req);
  }
});
