import { createServiceClient } from '../_shared/supabase.ts';
import { verifyRazorpayWebhookSignature } from '../_shared/razorpay.ts';

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
  }

  const webhookSecret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET');
  if (!webhookSecret) {
    return new Response(JSON.stringify({ error: 'Webhook secret missing' }), { status: 500 });
  }

  const rawBody = await req.text();
  const signature = req.headers.get('x-razorpay-signature') ?? '';
  const eventId = req.headers.get('x-razorpay-event-id') ?? '';

  const isValid = await verifyRazorpayWebhookSignature(rawBody, signature, webhookSecret);
  if (!isValid) {
    return new Response(JSON.stringify({ error: 'Invalid webhook signature' }), { status: 400 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return new Response(JSON.stringify({ error: 'Malformed JSON payload' }), { status: 400 });
  }

  const eventType = String(payload.event ?? 'unknown');
  const paymentEntity = (payload.payload as Record<string, { entity?: Record<string, unknown> }> | undefined)?.payment?.entity;
  const refundEntity = (payload.payload as Record<string, { entity?: Record<string, unknown> }> | undefined)?.refund?.entity;

  const rzpOrderId = typeof paymentEntity?.order_id === 'string' ? paymentEntity.order_id : null;
  const rzpPaymentId = typeof paymentEntity?.id === 'string'
    ? paymentEntity.id
    : typeof refundEntity?.payment_id === 'string'
    ? refundEntity.payment_id
    : null;

  const providerEventId = eventId || `${eventType}:${rzpPaymentId ?? ''}:${payload.created_at ?? Date.now()}`;
  const supabase = createServiceClient();

  // Idempotent insert: ignore duplicate webhook deliveries
  const { error: insertEventError } = await supabase.from('payment_events').insert({
    provider: 'razorpay',
    provider_event_id: providerEventId,
    event_type: eventType,
    razorpay_order_id: rzpOrderId,
    razorpay_payment_id: rzpPaymentId,
    signature_verified: true,
    processed: false,
    payload,
  });

  if (insertEventError?.code === '23505') {
    return new Response(JSON.stringify({ status: 'duplicate_ignored' }), { status: 200 });
  }

  try {
    if ((eventType === 'payment.captured' || eventType === 'order.paid') && rzpOrderId && rzpPaymentId) {
      const { data: order } = await supabase
        .from('orders')
        .select('id, amount_paise, currency')
        .eq('razorpay_order_id', rzpOrderId)
        .single();

      if (order) {
        await supabase.rpc('fulfill_verified_order', {
          p_order_id: order.id,
          p_razorpay_order_id: rzpOrderId,
          p_razorpay_payment_id: rzpPaymentId,
          p_razorpay_signature: signature,
          p_amount_paise: Number(paymentEntity?.amount ?? order.amount_paise),
          p_currency: String(paymentEntity?.currency ?? order.currency),
          p_method: typeof paymentEntity?.method === 'string' ? paymentEntity.method : 'webhook',
          p_raw_response: paymentEntity ?? {},
        });
      }
    } else if (eventType === 'payment.failed' && rzpOrderId) {
      await supabase
        .from('orders')
        .update({ status: 'failed' })
        .eq('razorpay_order_id', rzpOrderId)
        .eq('status', 'pending');
    } else if (eventType === 'refund.processed' && rzpPaymentId) {
      const { data: payment } = await supabase
        .from('payments')
        .select('order_id')
        .eq('razorpay_payment_id', rzpPaymentId)
        .single();

      if (payment) {
        await supabase
          .from('payments')
          .update({ status: 'refunded', refunded_at: new Date().toISOString() })
          .eq('razorpay_payment_id', rzpPaymentId);

        await supabase
          .from('orders')
          .update({ status: 'refunded' })
          .eq('id', payment.order_id);

        await supabase
          .from('invitation_entitlements')
          .update({ is_active: false, revoked_at: new Date().toISOString() })
          .eq('order_id', payment.order_id);
      }
    }

    await supabase
      .from('payment_events')
      .update({ processed: true, processed_at: new Date().toISOString() })
      .eq('provider_event_id', providerEventId);

    return new Response(JSON.stringify({ status: 'ok' }), { status: 200 });
  } catch (err) {
    console.error('Webhook processing error:', err);
    await supabase
      .from('payment_events')
      .update({ processing_error: String(err) })
      .eq('provider_event_id', providerEventId);
    return new Response(JSON.stringify({ error: 'Processing error' }), { status: 500 });
  }
});
