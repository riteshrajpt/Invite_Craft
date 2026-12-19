import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useLoadingStore } from '@/stores/loadingStore';

function getRouteMessage(pathname: string): string {
  if (pathname.startsWith('/editor')) return 'Opening Invitation Studio…';
  if (pathname.startsWith('/templates/')) return 'Preparing template preview…';
  if (pathname.startsWith('/templates')) return 'Curating template collection…';
  if (pathname.startsWith('/categories')) return 'Loading occasions…';
  if (pathname.startsWith('/checkout')) return 'Securing checkout…';
  if (pathname.startsWith('/dashboard')) return 'Loading your invitations…';
  if (pathname.startsWith('/admin')) return 'Opening Admin Console…';
  if (pathname.startsWith('/i/')) return 'Opening celebration website…';
  if (pathname.startsWith('/pricing')) return 'Loading plans…';
  if (pathname.startsWith('/login')) return 'Preparing sign in…';
  return 'Crafting your moment…';
}

export function InviteCraftLoaderMark({ size = 64 }: { size?: number }) {
  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {/* Rotating fine gold outer ring */}
      <motion.svg
        viewBox="0 0 80 80"
        className="absolute inset-0 h-full w-full"
        animate={{ rotate: 360 }}
        transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
      >
        <circle
          cx="40"
          cy="40"
          r="37"
          fill="none"
          stroke="#C29D68"
          strokeOpacity="0.22"
          strokeWidth="1.8"
        />
        <path
          d="M40 3 A37 37 0 0 1 77 40"
          fill="none"
          stroke="#C29D68"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </motion.svg>

      {/* Breathing inner forest envelope seal */}
      <motion.div
        animate={{ scale: [0.94, 1.03, 0.94] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        className="flex items-center justify-center rounded-2xl bg-forest shadow-stationery"
        style={{ width: size * 0.66, height: size * 0.66 }}
      >
        <svg viewBox="0 0 64 64" className="h-[72%] w-[72%]" fill="none">
          <rect
            x="10"
            y="18"
            width="44"
            height="30"
            rx="4"
            stroke="#FAF7F2"
            strokeWidth="2.6"
          />
          <motion.path
            d="M11 20L32 36L53 20"
            stroke="#C29D68"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.circle
            cx="32"
            cy="11"
            r="3"
            fill="#C29D68"
            animate={{ opacity: [0.4, 1, 0.4], scale: [0.85, 1.2, 0.85] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
          />
        </svg>
      </motion.div>
    </div>
  );
}

/** Automatically triggers the gold progress bar + graceful overlay on route changes */
export function RouteChangeLoader() {
  const { pathname, search } = useLocation();
  const isFirstRender = useRef(true);
  const startRoute = useLoadingStore((s) => s.startRoute);
  const stopRoute = useLoadingStore((s) => s.stopRoute);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    startRoute(getRouteMessage(pathname));
    const timer = window.setTimeout(() => {
      stopRoute();
    }, 360);
    return () => {
      window.clearTimeout(timer);
      stopRoute();
    };
  }, [pathname, search, startRoute, stopRoute]);

  return null;
}

/** Fixed top gold shimmer progress bar + luxury center overlay */
export function GlobalLoaderOverlay() {
  const isRouteLoading = useLoadingStore((s) => s.isRouteLoading);
  const isActionLoading = useLoadingStore((s) => s.isActionLoading);
  const message = useLoadingStore((s) => s.message);
  const visible = isRouteLoading || isActionLoading;

  return (
    <>
      {/* Top golden progress bar */}
      <AnimatePresence>
        {visible && (
          <motion.div
            key="top-loader-bar"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="pointer-events-none fixed left-0 right-0 top-0 z-[100] h-[3px] overflow-hidden bg-gold/15"
            aria-hidden="true"
          >
            <motion.div
              className="h-full w-2/3 rounded-full bg-gradient-to-r from-forest via-gold to-forest"
              initial={{ x: '-100%' }}
              animate={{ x: '200%' }}
              transition={{ duration: 0.9, repeat: Infinity, ease: [0.22, 1, 0.36, 1] }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full-viewport translucent luxury loader */}
      <AnimatePresence>
        {visible && (
          <motion.div
            key="global-loader-overlay"
            role="status"
            aria-live="polite"
            aria-label={message}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-ivory/75 backdrop-blur-[3px]"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 4 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="flex min-w-[230px] flex-col items-center rounded-stationery border border-gold/30 bg-white/95 px-8 py-6 text-center shadow-stationery"
            >
              <InviteCraftLoaderMark size={64} />
              <p className="mt-4 font-display text-base font-semibold text-forest">
                Invite<span className="text-gold-600">Craft</span>
              </p>
              <p className="mt-1 text-xs font-medium tracking-wide text-charcoal-muted">
                {message}
              </p>
              <div className="mt-3 flex items-center gap-1.5" aria-hidden="true">
                {[0, 1, 2].map((dot) => (
                  <motion.span
                    key={dot}
                    className="h-1.5 w-1.5 rounded-full bg-gold"
                    animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }}
                    transition={{
                      duration: 0.9,
                      repeat: Infinity,
                      delay: dot * 0.16,
                      ease: 'easeInOut',
                    }}
                  />
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
