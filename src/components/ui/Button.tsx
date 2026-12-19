import React from 'react';
import { cn } from '@/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'gold' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading = false, disabled, children, ...props }, ref) => {
    const variants = {
      primary:
        'bg-forest text-ivory hover:bg-forest-600 active:bg-forest-800 shadow-card border border-forest',
      secondary:
        'bg-ivory-200 text-forest hover:bg-ivory-300 border border-ivory-300',
      gold:
        'bg-gold text-white hover:bg-gold-500 active:bg-gold-600 shadow-gold border border-gold',
      outline:
        'bg-white/80 text-forest border border-forest/25 hover:border-forest hover:bg-forest-50',
      ghost:
        'bg-transparent text-forest hover:bg-forest/5 border border-transparent',
      danger:
        'bg-red-700 text-white hover:bg-red-800 border border-red-700',
    };

    const sizes = {
      sm: 'min-h-[36px] px-3.5 py-1.5 text-sm rounded-full',
      md: 'min-h-[44px] px-5 py-2.5 text-sm rounded-full',
      lg: 'min-h-[50px] px-7 py-3 text-base rounded-full',
      icon: 'h-10 w-10 p-0 rounded-full',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          'inline-flex items-center justify-center gap-2 font-medium transition-all duration-200 ease-luxe disabled:opacity-50 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 whitespace-nowrap',
          variants[variant],
          sizes[size],
          className,
        )}
        {...props}
      >
        {loading && (
          <span
            className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
            aria-hidden="true"
          />
        )}
        {children}
      </button>
    );
  },
);
Button.displayName = 'Button';
