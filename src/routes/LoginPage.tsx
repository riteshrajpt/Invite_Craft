import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Mail, ShieldCheck, ArrowRight, Sparkles, CheckCircle2 } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { supabase, isSupabaseConfigured, isGoogleAuthEnabled } from '@/services/supabase';
import { Button } from '@/components/ui/Button';
import { Input, Label, Card, Badge } from '@/components/ui/Primitives';
import { toast } from '@/stores/toastStore';
import { useLoadingStore } from '@/stores/loadingStore';
import { generateId } from '@/utils';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const signInWithProfile = useAppStore((s) => s.signInWithProfile);
  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';

  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [magicSent, setMagicSent] = useState(false);

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!cleaned || !cleaned.includes('@')) {
      toast('Enter a valid email', undefined, 'error');
      return;
    }

    setLoading(true);
    useLoadingStore.getState().startAction('Signing you in securely…');
    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.auth.signInWithOtp({
          email: cleaned,
          options: { emailRedirectTo: `${window.location.origin}${from}` },
        });
        if (error) throw error;
        setMagicSent(true);
        toast('Magic link sent', 'Check your inbox to finish signing in.', 'success');
      } else {
        // Local Sandbox sign-in
        await new Promise((r) => window.setTimeout(r, 380));
        signInWithProfile({
          id: `usr_${btoa(cleaned).replace(/[^a-zA-Z0-9]/g, '').slice(0, 12) || generateId('u')}`,
          email: cleaned,
          fullName: fullName.trim() || cleaned.split('@')[0],
          role: 'customer',
          preferredLanguage: 'en',
          createdAt: new Date().toISOString(),
        });
        toast('Signed in (Local Preview Mode)', 'Any guest drafts have been linked to your account.', 'success');
        navigate(from, { replace: true });
      }
    } catch (err) {
      toast('Sign-in failed', err instanceof Error ? err.message : 'Please try again.', 'error');
    } finally {
      setLoading(false);
      useLoadingStore.getState().stopAction();
    }
  };

  const handleGoogleLogin = async () => {
    if (!supabase) return;
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}${from}` },
    });
  };

  const handleDemoLogin = (role: 'customer' | 'admin') => {
    if (role === 'admin') {
      signInWithProfile({
        id: 'usr_admin_demo',
        email: 'admin@invitecraft.app',
        fullName: 'InviteCraft Studio Admin',
        role: 'admin',
        preferredLanguage: 'en',
        createdAt: '2026-12-01T08:00:00.000Z',
      });
      toast('Signed in as Admin (Local Preview)', undefined, 'success');
      navigate('/admin', { replace: true });
    } else {
      signInWithProfile({
        id: 'usr_customer_demo',
        email: 'guest@invitecraft.app',
        fullName: 'Priya & Aarav',
        role: 'customer',
        preferredLanguage: 'en-hi',
        createdAt: new Date().toISOString(),
      });
      toast('Signed in as Customer (Local Preview)', 'Your drafts are now attached to this account.', 'success');
      navigate(from, { replace: true });
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center px-4 py-12">
      <Card className="p-7 sm:p-8">
        <div className="text-center">
          <Badge variant="gold" className="mb-3">
            <ShieldCheck className="h-3.5 w-3.5" /> Passwordless Email Access
          </Badge>
          <h1 className="font-display text-3xl font-semibold text-forest">Welcome to InviteCraft</h1>
          <p className="mt-2 text-sm text-charcoal-muted">
            Sign in to save your drafts, unlock HD downloads, and manage RSVPs.
          </p>
        </div>

        {magicSent ? (
          <div className="mt-8 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center">
            <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-700" />
            <h2 className="mt-3 font-display text-xl font-semibold text-emerald-900">Check Your Inbox</h2>
            <p className="mt-1.5 text-xs text-emerald-800">
              We sent a secure sign-in link to <strong>{email}</strong>. Click it to return directly to your invitation.
            </p>
          </div>
        ) : (
          <form onSubmit={handleMagicLink} className="mt-7 space-y-4">
            {!isSupabaseConfigured && (
              <div>
                <Label htmlFor="login-name">Full Name (Optional)</Label>
                <Input
                  id="login-name"
                  placeholder="Meera Sharma"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
            )}
            <div>
              <Label htmlFor="login-email">Email Address</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-subtle" />
                <Input
                  id="login-email"
                  type="email"
                  required
                  placeholder="you@example.com"
                  className="pl-10"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>
            <Button type="submit" size="lg" className="w-full" loading={loading}>
              {isSupabaseConfigured ? 'Send Magic Link' : 'Continue with Email'}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        )}

        {isSupabaseConfigured && isGoogleAuthEnabled && (
          <div className="mt-4">
            <Button variant="outline" className="w-full" onClick={handleGoogleLogin}>
              Continue with Google
            </Button>
          </div>
        )}

        {!isSupabaseConfigured && (
          <div className="mt-6 rounded-2xl border border-dashed border-gold/50 bg-gold-50/70 p-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-gold-800">
              <Sparkles className="h-3.5 w-3.5" /> Local Preview Quick Accounts
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-charcoal-muted">
              Supabase env variables are not set yet. Use a local sandbox profile to test checkout, publishing, RSVP, and admin management.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button size="sm" variant="secondary" onClick={() => handleDemoLogin('customer')}>
                Customer Demo
              </Button>
              <Button size="sm" variant="outline" onClick={() => handleDemoLogin('admin')}>
                Admin Demo
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
