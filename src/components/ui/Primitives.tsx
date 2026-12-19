import React from 'react';
import { cn } from '@/utils';

export function Badge({
  children,
  variant = 'default',
  className,
}: {
  children: React.ReactNode;
  variant?: 'default' | 'forest' | 'gold' | 'rose' | 'success' | 'warning' | 'danger' | 'outline';
  className?: string;
}) {
  const variants = {
    default: 'bg-ivory-200 text-charcoal-soft border border-ivory-300',
    forest: 'bg-forest text-ivory border border-forest',
    gold: 'bg-gold-50 text-gold-700 border border-gold-200',
    rose: 'bg-rose-blush text-forest border border-rose-dusty',
    success: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
    warning: 'bg-amber-50 text-amber-800 border border-amber-200',
    danger: 'bg-red-50 text-red-800 border border-red-200',
    outline: 'bg-transparent text-forest border border-forest/25',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium leading-5',
        variants[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Card({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'rounded-stationery bg-white border border-ivory-300/80 shadow-card',
        className,
      )}
    >
      {children}
    </div>
  );
}

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'w-full min-h-[44px] rounded-xl border border-ivory-300 bg-white px-3.5 py-2.5 text-sm text-charcoal placeholder:text-charcoal-subtle/70 transition-colors focus:border-forest focus:outline-none focus:ring-2 focus:ring-gold/30 disabled:opacity-60',
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'w-full rounded-xl border border-ivory-300 bg-white px-3.5 py-2.5 text-sm text-charcoal placeholder:text-charcoal-subtle/70 transition-colors focus:border-forest focus:outline-none focus:ring-2 focus:ring-gold/30 disabled:opacity-60 resize-y',
      className,
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export function Label({
  children,
  htmlFor,
  className,
}: {
  children: React.ReactNode;
  htmlFor?: string;
  className?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className={cn('block text-xs font-semibold uppercase tracking-wide text-charcoal-muted mb-1.5', className)}
    >
      {children}
    </label>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-stationery border border-dashed border-ivory-400 bg-white/70 px-6 py-14 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-forest-50 text-forest">
        {icon}
      </div>
      <h3 className="font-display text-xl font-semibold text-forest">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-charcoal-muted">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
