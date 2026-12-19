import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, User, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useAppStore } from '@/stores/appStore';
import { isSupabaseConfigured } from '@/services/supabase';
import { cn } from '@/utils';

const NAV_LINKS = [
  { to: '/templates', label: 'Templates' },
  { to: '/categories', label: 'Categories' },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/pricing', label: 'Pricing' },
];

export function BrandLogo() {
  return (
    <Link to="/" className="flex items-center gap-2.5 shrink-0" aria-label="InviteCraft Home">
      <svg width="34" height="34" viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill="#233C34" />
        <rect x="6" y="6" width="52" height="52" rx="12" stroke="#C29D68" strokeWidth="1.6" strokeOpacity="0.75" />
        <path d="M18 22L32 33L46 22" stroke="#C29D68" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="18" y="21" width="28" height="22" rx="3" stroke="#FAF7F2" strokeWidth="2" />
        <circle cx="32" cy="15" r="2.2" fill="#C29D68" />
      </svg>
      <div className="leading-none">
        <span className="font-display text-lg font-semibold tracking-tight text-forest">
          Invite<span className="text-gold-600">Craft</span>
        </span>
      </div>
    </Link>
  );
}

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const currentUser = useAppStore((s) => s.currentUser);
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 border-b border-ivory-300/80 bg-ivory/95 backdrop-blur-md">
      {!isSupabaseConfigured && (
        <div className="bg-forest px-3 py-1 text-center text-[11px] text-ivory/90">
          <span className="font-medium text-gold-200">Local Preview Mode:</span> Connect Supabase &amp; Razorpay test keys in <code className="rounded bg-white/10 px-1">.env.local</code> for live cloud persistence and payments.
        </div>
      )}
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <BrandLogo />

        <nav className="hidden lg:flex items-center gap-7" aria-label="Main navigation">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                cn(
                  'text-sm font-medium transition-colors',
                  isActive ? 'text-forest underline decoration-gold underline-offset-8' : 'text-charcoal-muted hover:text-forest',
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          {currentUser ? (
            <>
              {currentUser.role === 'admin' && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold-50 px-3.5 py-1.5 text-xs font-semibold text-gold-700 hover:bg-gold-100"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin
                </Link>
              )}
              <Button variant="outline" size="sm" onClick={() => navigate('/dashboard')}>
                <User className="h-4 w-4" />
                Dashboard
              </Button>
            </>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>
              Login
            </Button>
          )}
          <Button variant="primary" size="sm" onClick={() => navigate('/templates')}>
            Create Invitation
          </Button>
        </div>

        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-ivory-300 text-forest lg:hidden"
          onClick={() => setMenuOpen((o) => !o)}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-ivory-300 bg-ivory px-4 pb-5 pt-3 lg:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'rounded-xl px-3.5 py-3 text-sm font-medium',
                    isActive ? 'bg-forest text-ivory' : 'text-forest hover:bg-ivory-200',
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
            <div className="mt-3 flex flex-col gap-2 border-t border-ivory-300 pt-3">
              {currentUser ? (
                <>
                  <Button variant="outline" onClick={() => { setMenuOpen(false); navigate('/dashboard'); }}>
                    <User className="h-4 w-4" /> My Dashboard
                  </Button>
                  {currentUser.role === 'admin' && (
                    <Button variant="secondary" onClick={() => { setMenuOpen(false); navigate('/admin'); }}>
                      <ShieldCheck className="h-4 w-4" /> Admin Console
                    </Button>
                  )}
                </>
              ) : (
                <Button variant="outline" onClick={() => { setMenuOpen(false); navigate('/login'); }}>
                  Login
                </Button>
              )}
              <Button variant="primary" onClick={() => { setMenuOpen(false); navigate('/templates'); }}>
                Create Invitation
              </Button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
