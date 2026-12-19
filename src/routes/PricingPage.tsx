import { useNavigate } from 'react-router-dom';
import { Check, ShieldCheck } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Primitives';
import { formatPrice, cn } from '@/utils';

export function PricingPage() {
  const plans = useAppStore((s) => s.plans);
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold-700">Pricing</p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-forest">Simple, Honest One-Time Plans</h1>
        <p className="mt-3 text-sm text-charcoal-muted sm:text-base">
          Preview every template for free. Prices are verified server-side during Razorpay checkout.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {plans.map((plan) => (
          <div
            key={plan.id}
            className={cn(
              'flex flex-col rounded-stationery border p-7',
              plan.isFeatured ? 'border-gold bg-forest text-ivory shadow-stationery' : 'border-ivory-300 bg-white shadow-card',
            )}
          >
            {plan.isFeatured && <Badge variant="gold" className="self-start mb-3">Recommended</Badge>}
            {plan.isFuture && <Badge variant="rose" className="self-start mb-3">Future Plan</Badge>}
            <h2 className={cn('font-display text-2xl font-semibold', plan.isFeatured ? 'text-ivory' : 'text-forest')}>
              {plan.name}
            </h2>
            <p className={cn('mt-1 text-sm', plan.isFeatured ? 'text-ivory/80' : 'text-charcoal-muted')}>{plan.tagline}</p>
            <div className="mt-5 font-display text-4xl font-semibold">
              <span className={plan.isFeatured ? 'text-gold-200' : 'text-forest'}>
                {formatPrice(plan.pricePaise, plan.currency)}
              </span>
            </div>
            <ul className="mt-6 flex-1 space-y-2.5 text-sm">
              {plan.features.map((f) => (
                <li key={f} className="flex items-start gap-2.5">
                  <Check className={cn('mt-0.5 h-4 w-4 shrink-0', plan.isFeatured ? 'text-gold-300' : 'text-forest')} />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            <div className="mt-7">
              {plan.isFuture || !plan.isActive ? (
                <Button variant="outline" className="w-full" disabled>Not Yet Available</Button>
              ) : (
                <Button variant={plan.isFeatured ? 'gold' : 'primary'} className="w-full" onClick={() => navigate('/templates')}>
                  Select a Template
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-12 flex items-center justify-center gap-2 text-xs text-charcoal-muted">
        <ShieldCheck className="h-4 w-4 text-forest" />
        All purchases are verified server-side via Razorpay signatures and webhooks before unlocking exports.
      </div>
    </div>
  );
}
