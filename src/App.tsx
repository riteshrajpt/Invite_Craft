import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { HomePage } from '@/routes/HomePage';
import { TemplatesPage } from '@/routes/TemplatesPage';
import { CategoriesPage } from '@/routes/CategoriesPage';
import { TemplateDetailPage } from '@/routes/TemplateDetailPage';
import { PricingPage } from '@/routes/PricingPage';
import { HowItWorksPage } from '@/routes/HowItWorksPage';
import { PolicyPage } from '@/routes/PolicyPage';
import { EditorPage } from '@/routes/EditorPage';
import { LoginPage } from '@/routes/LoginPage';
import { CheckoutPage } from '@/routes/CheckoutPage';
import { DashboardPage } from '@/routes/DashboardPage';
import { PublicInvitationPage } from '@/routes/PublicInvitationPage';
import { AdminPage } from '@/routes/AdminPage';
import { Toaster } from '@/components/ui/Toaster';
import { GlobalLoaderOverlay, RouteChangeLoader } from '@/components/ui/LuxuryLoader';
import { supabase, isSupabaseConfigured } from '@/services/supabase';
import { useAppStore } from '@/stores/appStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 60_000, retry: 1 },
  },
});

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function SupabaseAuthSync() {
  const signInWithProfile = useAppStore((s) => s.signInWithProfile);
  const signOut = useAppStore((s) => s.signOut);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const client = supabase;

    const syncUser = async (userId: string, email?: string, meta?: Record<string, unknown>, createdAt?: string) => {
      const { data: profile } = await client
        .from('profiles')
        .select('full_name, phone, role, preferred_language')
        .eq('id', userId)
        .maybeSingle();

      signInWithProfile({
        id: userId,
        email: email ?? '',
        fullName:
          profile?.full_name ||
          (typeof meta?.full_name === 'string' ? meta.full_name : '') ||
          (email ? email.split('@')[0] : 'Guest'),
        phone: profile?.phone ?? undefined,
        role: profile?.role === 'admin' ? 'admin' : 'customer',
        preferredLanguage:
          profile?.preferred_language === 'hi' || profile?.preferred_language === 'en-hi'
            ? profile.preferred_language
            : 'en',
        createdAt: createdAt ?? new Date().toISOString(),
      });
    };

    client.auth.getSession().then(({ data }) => {
      const u = data.session?.user;
      if (u) {
        void syncUser(u.id, u.email, u.user_metadata, u.created_at);
      } else {
        const hasAuthCallback =
          window.location.hash.includes('access_token') ||
          window.location.search.includes('code=');
        if (!hasAuthCallback) {
          signOut();
        }
      }
    });

    const { data: sub } = client.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        signOut();
      } else if (session?.user) {
        void syncUser(
          session.user.id,
          session.user.email,
          session.user.user_metadata,
          session.user.created_at,
        );
      }
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, [signInWithProfile, signOut]);

  return null;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ScrollToTop />
        <SupabaseAuthSync />
        <RouteChangeLoader />
        <Routes>
          {/* Full-screen studio editor */}
          <Route path="/editor/:templateSlug" element={<EditorPage />} />
          <Route path="/editor/draft/:invitationId" element={<EditorPage />} />

          {/* Standalone shareable mobile invitation website */}
          <Route path="/i/:slug" element={<PublicInvitationPage />} />

          {/* Public marketing, gallery, dashboard & admin inside shared chrome */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/templates" element={<TemplatesPage />} />
            <Route path="/templates/:slug" element={<TemplateDetailPage />} />
            <Route path="/categories" element={<CategoriesPage />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/how-it-works" element={<HowItWorksPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/checkout/:invitationId" element={<CheckoutPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/privacy" element={<PolicyPage type="privacy" />} />
            <Route path="/terms" element={<PolicyPage type="terms" />} />
            <Route path="/refund-policy" element={<PolicyPage type="refund" />} />
            <Route path="*" element={<HomePage />} />
          </Route>
        </Routes>
        <Toaster />
        <GlobalLoaderOverlay />
      </BrowserRouter>
    </QueryClientProvider>
  );
}
