import { supabase, isSupabaseConfigured, isRazorpayConfigured } from '@/services/supabase';
import type { PlanCode } from '@/types';

interface RazorpayHandlerResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: { name?: string; email?: string; contact?: string };
  theme?: { color?: string };
  handler: (response: RazorpayHandlerResponse) => void;
  modal?: { ondismiss?: () => void };
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => {
      open: () => void;
      on: (event: string, cb: (payload: unknown) => void) => void;
    };
  }
}

export function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export const isLivePaymentAvailable = isSupabaseConfigured && isRazorpayConfigured;

export async function createServerRazorpayOrder(invitationId: string, planCode: PlanCode) {
  if (!supabase) {
    throw new Error('Supabase is not configured. Use Sandbox Test Mode for local preview.');
  }
  const { data, error } = await supabase.functions.invoke('create-order', {
    body: { invitation_id: invitationId, plan_code: planCode },
  });
  if (error) throw new Error(error.message || 'Could not create order');
  return data as {
    order_id: string;
    order_number: string;
    razorpay_order_id: string;
    amount_paise: number;
    currency: string;
    key_id: string;
    plan_name: string;
  };
}

export async function verifyServerRazorpayPayment(payload: {
  order_id: string;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}) {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }
  const { data, error } = await supabase.functions.invoke('verify-payment', {
    body: payload,
  });
  if (error) throw new Error(error.message || 'Payment verification failed');
  return data;
}

export async function checkServerOrderStatus(orderId: string) {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }
  const { data, error } = await supabase.functions.invoke('check-order-status', {
    body: { order_id: orderId },
  });
  if (error) throw new Error(error.message || 'Could not check payment status');
  return data as {
    paid: boolean;
    status: string;
    order_id?: string;
    razorpay_payment_id?: string;
    error_description?: string | null;
  };
}
