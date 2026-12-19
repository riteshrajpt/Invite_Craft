import { getCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import { authenticateRequest, createServiceClient } from '../_shared/supabase.ts';
import { getRazorpayAuthHeader, verifyRazorpayPaymentSignature } from '../_shared/razorpay.ts';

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
    const razorpayOrderId = typeof body?.razorpay_order_id === 'string' ? body.razorpay_order_id : '';
    const razorpayPaymentId = typeof body?.razorpay_payment_id === 'string' ? body.razorpay_payment_id : '';
    const razorpaySignature = typeof body?.razorpay_signature === 'string' ? body.razorpay_signature : '';

    if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return jsonResponse({ error: 'Missing required payment verification fields' }, 400, req);
    }

    const secret = Deno.env.get('RAZORPAY_KEY_SECRET');
    if (!secret) {
      return jsonResponse({ error: 'Payment verification not configured' }, 500, req);
    }

    const supabase = createServiceClient();

    // 1. Verify order belongs to authenticated user
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('id, user_id, invitation_id, razorpay_order_id, amount_paise, currency, status')
      .eq('id', orderId)
      .eq('user_id', user.id)
      .single();

    if (orderError || !order) {
      return jsonResponse({ error: 'Order not found' }, 404, req);
    }

    if (order.razorpay_order_id !== razorpayOrderId) {
      return jsonResponse({ error: 'Order ID mismatch' }, 400, req);
    }

    // 2. Cryptographically verify Razorpay checkout signature
    const isValidSignature = await verifyRazorpayPaymentSignature(
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      secret,
    );

    if (!isValidSignature) {
      await supabase.from('audit_logs').insert({
        actor_id: user.id,
        action: 'payment.invalid_signature',
        entity_type: 'order',
        entity_id: order.id,
        details: { razorpay_payment_id: razorpayPaymentId },
      });
      return jsonResponse({ error: 'Invalid payment signature' }, 400, req);
    }

    // 3. Re-fetch authoritative payment record from Razorpay API
    const rzpRes = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(razorpayPaymentId)}`, {
      headers: { Authorization: getRazorpayAuthHeader() },
    });

    if (!rzpRes.ok) {
      return jsonResponse({ error: 'Could not confirm payment with gateway' }, 502, req);
    }

    const rzpPayment = await rzpRes.json();

    if (
      rzpPayment.order_id !== order.razorpay_order_id ||
      Number(rzpPayment.amount) !== order.amount_paise ||
      String(rzpPayment.currency).toUpperCase() !== order.currency.toUpperCase()
    ) {
      return jsonResponse({ error: 'Payment amount, currency, or order mismatch' }, 400, req);
    }

    if (!['captured', 'authorized'].includes(rzpPayment.status)) {
      return jsonResponse({ error: `Payment is in unexpected status: ${rzpPayment.status}` }, 400, req);
    }

    // 4. Atomically fulfill order & grant entitlements via DB RPC
    const { data: entitlement, error: fulfillError } = await supabase.rpc('fulfill_verified_order', {
      p_order_id: order.id,
      p_razorpay_order_id: razorpayOrderId,
      p_razorpay_payment_id: razorpayPaymentId,
      p_razorpay_signature: razorpaySignature,
      p_amount_paise: Number(rzpPayment.amount),
      p_currency: String(rzpPayment.currency),
      p_method: typeof rzpPayment.method === 'string' ? rzpPayment.method : 'unknown',
      p_raw_response: rzpPayment,
    });

    if (fulfillError) {
      console.error('fulfill_verified_order failed:', fulfillError);
      return jsonResponse({ error: 'Order fulfillment failed' }, 500, req);
    }

    return jsonResponse({ verified: true, order_id: order.id, entitlement }, 200, req);
  } catch (err) {
    console.error('verify-payment error:', err);
    return jsonResponse({ error: 'Internal server error' }, 500, req);
  }
});
