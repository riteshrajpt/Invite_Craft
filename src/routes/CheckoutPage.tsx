import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Download,
  Globe,
  Lock,
  ShieldCheck,
  XCircle,
  AlertTriangle,
} from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { InvitationArtwork } from '@/features/templates/InvitationArtwork';
import {
  checkServerOrderStatus,
  createServerRazorpayOrder,
  isLivePaymentAvailable,
  loadRazorpayScript,
  verifyServerRazorpayPayment,
} from '@/services/payments';
import { upsertCloudInvitation } from '@/services/cloudSync';
import { Button } from '@/components/ui/Button';
import { Badge, Card } from '@/components/ui/Primitives';
import { toast } from '@/stores/toastStore';
import { useLoadingStore } from '@/stores/loadingStore';
import { formatPrice, generateId, cn } from '@/utils';
import type { Order, PlanCode } from '@/types';

export function CheckoutPage() {
  const { invitationId } = useParams();
  const navigate = useNavigate();

  const currentUser = useAppStore((s) => s.currentUser);
  const invitations = useAppStore((s) => s.invitations);
  const templates = useAppStore((s) => s.templates);
  const plans = useAppStore((s) => s.plans);
  const createPendingOrder = useAppStore((s) => s.createPendingOrder);
  const fulfillVerifiedOrder = useAppStore((s) => s.fulfillVerifiedOrder);
  const markOrderFailedOrCancelled = useAppStore((s) => s.markOrderFailedOrCancelled);
  const recordWebhookEvent = useAppStore((s) => s.recordWebhookEvent);
  const getEntitlementForInvitation = useAppStore((s) => s.getEntitlementForInvitation);

  const invitation = invitations.find((i) => i.id === invitationId);
  const template = invitation ? templates.find((t) => t.slug === invitation.templateSlug) : undefined;
  const activeEntitlement = invitation ? getEntitlementForInvitation(invitation.id) : undefined;

  const [selectedPlanCode, setSelectedPlanCode] = useState<PlanCode>('premium');
  const [processing, setProcessing] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [activeServerOrderId, setActiveServerOrderId] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [failureMessage, setFailureMessage] = useState<string | null>(null);
  const pollRef = useRef<number | null>(null);

  const stopPolling = () => {
    if (pollRef.current !== null) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  useEffect(() => () => stopPolling(), []);

  const unlockLocallyAndNavigate = (paymentId: string, planCode: PlanCode) => {
    if (!invitation || !currentUser) return;
    const pending = useAppStore.getState().createPendingOrder({
      invitationId: invitation.id,
      planCode,
      userId: currentUser.id,
    });
    useAppStore.getState().fulfillVerifiedOrder({
      orderId: pending.id,
      razorpayOrderId: pending.razorpayOrderId,
      razorpayPaymentId: paymentId,
      method: 'razorpay (verified)',
    });
    toast('Payment verified!', 'Your invitation is now unlocked.', 'success');
    navigate('/dashboard?tab=purchased');
  };

  const handleCheckPaymentStatus = async (orderIdOverride?: string, silent = false) => {
    const targetId = orderIdOverride ?? activeServerOrderId;
    if (!targetId) return;
    if (!silent) setCheckingStatus(true);
    try {
      const res = await checkServerOrderStatus(targetId);
      if (res.paid) {
        stopPolling();
        setProcessing(false);
        useLoadingStore.getState().stopAction();
        unlockLocallyAndNavigate(res.razorpay_payment_id || 'verified', selectedPlanCode);
      } else if (!silent) {
        setFailureMessage(
          res.error_description ||
            'Payment not yet confirmed by Razorpay. If money was debited, wait 1–2 minutes and click Check Payment Status again.',
        );
      }
    } catch (err) {
      if (!silent) {
        setFailureMessage(err instanceof Error ? err.message : 'Could not check payment status.');
      }
    } finally {
      if (!silent) setCheckingStatus(false);
    }
  };

  if (!invitation || !template) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl text-forest">Invitation Not Found</h1>
        <Button className="mt-6" onClick={() => navigate('/templates')}>Browse Templates</Button>
      </div>
    );
  }

  const selectedPlan = plans.find((p) => p.code === selectedPlanCode);

  const handleCheckout = async () => {
    if (!currentUser) {
      navigate('/login', { state: { from: `/checkout/${invitation.id}` } });
      return;
    }
    if (!selectedPlan || !selectedPlan.isActive || selectedPlan.isFuture) {
      toast('Selected plan is unavailable', undefined, 'error');
      return;
    }

    setFailureMessage(null);
    setProcessing(true);
    useLoadingStore.getState().startAction('Syncing invitation & creating order…');

    try {
      if (isLivePaymentAvailable) {
        const { cloudId } = await upsertCloudInvitation(invitation, currentUser.id);
        const loaded = await loadRazorpayScript();
        if (!loaded || !window.Razorpay) {
          throw new Error('Could not load Razorpay Checkout SDK.');
        }
        const orderData = await createServerRazorpayOrder(cloudId, selectedPlan.code);
        setActiveServerOrderId(orderData.order_id);
        useLoadingStore.getState().stopAction();

        // Poll Razorpay server-side every 5s in case the UPI QR iframe stays stuck after bank payment
        stopPolling();
        pollRef.current = window.setInterval(() => {
          void handleCheckPaymentStatus(orderData.order_id, true);
        }, 5000);

        const rzp = new window.Razorpay({
          key: orderData.key_id,
          amount: orderData.amount_paise,
          currency: orderData.currency,
          name: 'InviteCraft',
          description: `${orderData.plan_name} — ${invitation.title}`,
          order_id: orderData.razorpay_order_id,
          prefill: { name: currentUser.fullName, email: currentUser.email, contact: currentUser.phone },
          theme: { color: '#233C34' },
          handler: async (resp) => {
            stopPolling();
            useLoadingStore.getState().startAction('Confirming payment signature…');
            try {
              await verifyServerRazorpayPayment({
                order_id: orderData.order_id,
                razorpay_order_id: resp.razorpay_order_id,
                razorpay_payment_id: resp.razorpay_payment_id,
                razorpay_signature: resp.razorpay_signature,
              });
              unlockLocallyAndNavigate(resp.razorpay_payment_id, selectedPlan.code);
            } catch (err) {
              setFailureMessage(err instanceof Error ? err.message : 'Server signature verification failed.');
            } finally {
              setProcessing(false);
              useLoadingStore.getState().stopAction();
            }
          },
          modal: {
            ondismiss: () => {
              stopPolling();
              setProcessing(false);
              useLoadingStore.getState().stopAction();
              void handleCheckPaymentStatus(orderData.order_id, false);
            },
          },
        });
        rzp.open();
        return;
      }

      // Brief deliberate pause so user sees the verification loader in preview mode
      await new Promise((r) => window.setTimeout(r, 650));

      // Local Preview Test-Mode flow (explicitly labeled)
      const pending = createPendingOrder({
        invitationId: invitation.id,
        planCode: selectedPlan.code,
        userId: currentUser.id,
      });

      const fakePaymentId = `pay_test_${generateId('rzp').slice(-12)}`;
      const webhookEventId = `evt_${pending.id}`;
      // Idempotently simulate server verification + webhook reconciliation
      recordWebhookEvent(webhookEventId, pending.id, 'payment.captured');
      const ent = fulfillVerifiedOrder({
        orderId: pending.id,
        razorpayOrderId: pending.razorpayOrderId,
        razorpayPaymentId: fakePaymentId,
        method: 'upi (test mode)',
      });

      if (!ent) throw new Error('Order fulfillment failed');
      const updated = useAppStore.getState().orders.find((o) => o.id === pending.id) ?? pending;
      setCompletedOrder(updated);
      toast('Test-mode payment verified', 'Watermark removed & plan entitlements unlocked.', 'success');
    } catch (err) {
      setFailureMessage(err instanceof Error ? err.message : 'Payment error');
      setProcessing(false);
      useLoadingStore.getState().stopAction();
    } finally {
      if (!isLivePaymentAvailable) {
        setProcessing(false);
        useLoadingStore.getState().stopAction();
      }
    }
  };

  const handleSimulateOutcome = (status: 'failed' | 'cancelled') => {
    if (!currentUser) {
      navigate('/login', { state: { from: `/checkout/${invitation.id}` } });
      return;
    }
    const pending = createPendingOrder({
      invitationId: invitation.id,
      planCode: selectedPlanCode,
      userId: currentUser.id,
    });
    markOrderFailedOrCancelled(pending.id, status);
    setFailureMessage(
      status === 'failed'
        ? `Simulated payment failure for order ${pending.orderNumber}. Entitlements remain strictly locked.`
        : `Simulated checkout cancellation for order ${pending.orderNumber}. No features were unlocked.`,
    );
    toast(`Order marked ${status}`, 'Verified: protected export stays locked.', 'warning');
  };

  if (completedOrder) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <Card className="p-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <Badge variant="success" className="mt-4">Verified Test Payment</Badge>
          <h1 className="mt-3 font-display text-3xl font-semibold text-forest">Your Invitation Is Unlocked</h1>
          <p className="mt-2 text-sm text-charcoal-muted">
            Order <strong>{completedOrder.orderNumber}</strong> verified. Payment ID: <code className="text-xs">{completedOrder.razorpayPaymentId}</code>
          </p>

          <div className="mt-6 rounded-2xl border border-ivory-300 bg-ivory p-4 text-left text-sm space-y-1.5">
            <div className="flex justify-between"><span className="text-charcoal-muted">Invitation</span><span className="font-medium text-forest">{completedOrder.invitationTitle}</span></div>
            <div className="flex justify-between"><span className="text-charcoal-muted">Plan</span><span className="font-medium text-forest">{completedOrder.planName}</span></div>
            <div className="flex justify-between"><span className="text-charcoal-muted">Amount Paid</span><span className="font-semibold text-forest">{formatPrice(completedOrder.amountPaise, completedOrder.currency)}</span></div>
            <div className="flex justify-between"><span className="text-charcoal-muted">Status</span><span className="font-semibold text-emerald-700 uppercase">{completedOrder.status}</span></div>
          </div>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row justify-center">
            <Button variant="primary" onClick={() => navigate(`/editor/draft/${invitation.id}`)}>
              <Download className="h-4 w-4" /> Download Watermark-Free HD
            </Button>
            {completedOrder.planCode === 'premium' && (
              <Button variant="gold" onClick={() => navigate('/dashboard?tab=websites')}>
                <Globe className="h-4 w-4" /> Publish Invitation Website
              </Button>
            )}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <Link to={`/editor/draft/${invitation.id}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-charcoal-muted hover:text-forest">
        <ArrowLeft className="h-4 w-4" /> Back to Editor
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Plans */}
        <div className="lg:col-span-7 space-y-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold-700">Checkout</p>
            <h1 className="mt-1 font-display text-3xl font-semibold text-forest">Select Your Plan</h1>
            <p className="mt-1 text-sm text-charcoal-muted">
              Server-verified Razorpay checkout. Protected files only unlock after cryptographic signature verification.
            </p>
          </div>

          {!isLivePaymentAvailable && (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
              <div>
                <strong>Sandbox Test Mode Active:</strong> Configure <code>VITE_SUPABASE_URL</code>, <code>VITE_SUPABASE_ANON_KEY</code>, and <code>VITE_RAZORPAY_KEY_ID</code> plus Edge Function secrets to run live Razorpay test checkout.
              </div>
            </div>
          )}

          {activeEntitlement && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
              This invitation already has an active <strong>{activeEntitlement.planCode.toUpperCase()}</strong> plan. Upgrade to Premium below to unlock website publishing and RSVP management.
            </div>
          )}

          <div className="space-y-3">
            {plans.map((plan) => {
              const disabled = plan.isFuture || !plan.isActive;
              const selected = selectedPlanCode === plan.code;
              return (
                <button
                  key={plan.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => setSelectedPlanCode(plan.code)}
                  className={cn(
                    'w-full rounded-stationery border p-5 text-left transition-all',
                    selected ? 'border-forest bg-white ring-2 ring-gold/50 shadow-card' : 'border-ivory-300 bg-white/80 hover:border-gold',
                    disabled && 'cursor-not-allowed opacity-60',
                  )}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display text-xl font-semibold text-forest">{plan.name}</span>
                        {plan.isFeatured && <Badge variant="gold">Recommended</Badge>}
                        {plan.isFuture && <Badge variant="rose">Future Plan</Badge>}
                      </div>
                      <p className="mt-1 text-xs text-charcoal-muted">{plan.tagline}</p>
                    </div>
                    <span className="font-display text-2xl font-semibold text-forest">
                      {formatPrice(plan.pricePaise, plan.currency)}
                    </span>
                  </div>
                  <ul className="mt-3 grid grid-cols-1 gap-1.5 text-xs text-charcoal-soft sm:grid-cols-2">
                    {plan.features.slice(0, 4).map((f) => (
                      <li key={f} className="flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5 text-gold-600 shrink-0" /> {f}
                      </li>
                    ))}
                  </ul>
                </button>
              );
            })}
          </div>

          {failureMessage && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
              <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{failureMessage}</span>
            </div>
          )}

          <div className="space-y-3 pt-2">
            <Button size="lg" variant="primary" className="w-full" loading={processing} onClick={handleCheckout}>
              <Lock className="h-4 w-4" />
              {currentUser
                ? isLivePaymentAvailable
                  ? `Pay ${selectedPlan ? formatPrice(selectedPlan.pricePaise) : ''} with Razorpay`
                  : `Verify Test-Mode Payment (${selectedPlan ? formatPrice(selectedPlan.pricePaise) : ''})`
                : 'Sign In to Complete Checkout'}
            </Button>

            {isLivePaymentAvailable && activeServerOrderId && (
              <Button
                size="sm"
                variant="outline"
                className="w-full"
                loading={checkingStatus}
                onClick={() => void handleCheckPaymentStatus()}
              >
                I Have Already Paid — Check Payment Status
              </Button>
            )}

            {!isLivePaymentAvailable && (
              <div className="grid grid-cols-2 gap-2">
                <Button size="sm" variant="outline" onClick={() => handleSimulateOutcome('failed')}>
                  Simulate Failed Payment
                </Button>
                <Button size="sm" variant="outline" onClick={() => handleSimulateOutcome('cancelled')}>
                  Simulate Cancelled
                </Button>
              </div>
            )}

            <p className="flex items-center justify-center gap-1.5 text-xs text-charcoal-subtle">
              <ShieldCheck className="h-4 w-4 text-forest" /> Prices fetched authoritatively on server • HMAC-SHA256 verified
            </p>
          </div>
        </div>

        {/* Summary Card */}
        <div className="lg:col-span-5">
          <Card className="sticky top-24 p-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-gold-700">Order Summary</p>
            <div className="mx-auto mt-4 max-w-[210px]">
              <InvitationArtwork
                template={template}
                values={invitation.fieldValues}
                overrides={invitation.styleOverrides}
                dimension={invitation.dimension}
                watermark
                className="rounded-xl"
              />
            </div>
            <div className="mt-5 space-y-2 border-t border-ivory-200 pt-4 text-sm">
              <div className="flex justify-between"><span className="text-charcoal-muted">Design</span><span className="font-medium text-forest">{template.name}</span></div>
              <div className="flex justify-between"><span className="text-charcoal-muted">Format</span><span className="font-medium text-forest">{invitation.dimension} px</span></div>
              <div className="flex justify-between"><span className="text-charcoal-muted">Selected Plan</span><span className="font-medium text-forest">{selectedPlan?.name}</span></div>
              <div className="flex justify-between border-t border-ivory-200 pt-3 text-base font-semibold text-forest">
                <span>Total Due</span>
                <span>{selectedPlan ? formatPrice(selectedPlan.pricePaise, selectedPlan.currency) : '—'}</span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
