import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Globe,
  Languages,
  Palette,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Download,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Primitives';
import { InvitationArtwork } from '@/features/templates/InvitationArtwork';
import { TemplateCard } from '@/features/templates/TemplateCard';
import { useAppStore } from '@/stores/appStore';
import { formatPrice, cn } from '@/utils';

const FAQS = [
  {
    q: 'Can I personalize and preview an invitation before paying?',
    a: 'Yes. Every template can be customized without signing up and previewed freely with a subtle preview watermark. You only pay when you are ready to export a watermark-free HD image or publish your invitation website.',
  },
  {
    q: 'Do templates support Hindi invitations?',
    a: 'Yes. Our traditional Indian wedding, engagement, griha pravesh, and religious templates ship with Noto Serif Devanagari and Noto Sans Devanagari fonts and preserve Hindi text shaping in both live previews and HD exports.',
  },
  {
    q: 'What is the difference between Basic and Premium?',
    a: 'Basic (₹99) unlocks watermark-free HD PNG and JPG downloads (1080×1920 or 1080×1350) ready for WhatsApp, Instagram, and Facebook. Premium (₹299) adds a personalized mobile-first invitation website (/i/slug) with countdown, photo gallery, schedule, Google Maps directions, and RSVP management.',
  },
  {
    q: 'How are payments verified and protected?',
    a: 'Orders are created server-side using authoritative database pricing. After Razorpay checkout, our Supabase Edge Function verifies the HMAC-SHA256 payment signature, order ownership, amount, and status before unlocking downloads or publishing.',
  },
  {
    q: 'Are invitation websites private from search engines?',
    a: 'Yes. Published invitation links use unguessable slugs, include noindex/nofollow headers by default, never expose private account details, and can optionally be protected with a passcode.',
  },
];

export function HomePage() {
  const navigate = useNavigate();
  const allTemplates = useAppStore((s) => s.templates);
  const allCategories = useAppStore((s) => s.categories);
  const plans = useAppStore((s) => s.plans);
  const templates = useMemo(() => allTemplates.filter((t) => t.isPublished), [allTemplates]);
  const categories = useMemo(() => allCategories.filter((c) => c.isActive), [allCategories]);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const featured = templates.filter((t) => t.isFeatured).slice(0, 6);
  const heroMain = templates.find((t) => t.slug === 'royal-emerald-haveli') ?? templates[0];
  const heroLeft = templates.find((t) => t.slug === 'ivory-botanical-vows') ?? templates[1];
  const heroRight = templates.find((t) => t.slug === 'written-in-gold') ?? templates[2];

  return (
    <div className="paper-grain">
      {/* ---------------- HERO ---------------- */}
      <section className="relative overflow-hidden border-b border-ivory-300/70">
        <div className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-rose-dusty/35 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute bottom-0 left-0 h-80 w-80 rounded-full bg-gold/15 blur-3xl" aria-hidden="true" />

        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-24">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 space-y-6"
          >
            <Badge variant="gold" className="px-3.5 py-1 text-xs">
              <Sparkles className="h-3.5 w-3.5" /> Original Digital Stationery · English &amp; Hindi
            </Badge>
            <h1 className="font-display text-4xl font-semibold leading-[1.1] tracking-tight text-forest sm:text-5xl lg:text-[3.5rem]">
              Every Special Moment Deserves a Beautiful Invitation.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-charcoal-muted sm:text-lg">
              Create stunning personalized invitations for your special occasions and share them instantly.
            </p>
            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
              <Button size="lg" variant="primary" onClick={() => navigate('/templates')}>
                Create Your Invitation
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button size="lg" variant="outline" onClick={() => navigate('/categories')}>
                Explore Templates
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs font-medium text-charcoal-muted">
              <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-gold-600" /> Free live preview</span>
              <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-gold-600" /> HD PNG &amp; JPG export</span>
              <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-gold-600" /> Mobile RSVP website</span>
            </div>
          </motion.div>

          {/* Layered Invitation Composition + Mobile Website Preview */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="relative lg:col-span-6"
          >
            <div className="relative mx-auto flex max-w-lg items-center justify-center py-6">
              {heroLeft && (
                <div className="hidden w-40 -rotate-6 overflow-hidden rounded-2xl border-4 border-white shadow-stationery sm:block sm:-mr-10 sm:mt-16 z-10">
                  <InvitationArtwork template={heroLeft} values={heroLeft.sampleData} dimension="1080x1920" />
                </div>
              )}

              {heroMain && (
                <div className="relative z-20 w-56 sm:w-64 overflow-hidden rounded-[1.5rem] border-[6px] border-white shadow-stationery">
                  <InvitationArtwork template={heroMain} values={heroMain.sampleData} dimension="1080x1920" />
                </div>
              )}

              {heroRight && (
                <div className="relative z-10 -ml-10 mt-20 hidden w-40 rotate-6 overflow-hidden rounded-[1.5rem] border-4 border-forest bg-ivory shadow-stationery sm:block">
                  <div className="bg-forest px-2 py-1 text-center text-[8px] font-medium tracking-widest text-gold-200">
                    /i/ishita-arjun
                  </div>
                  <div className="p-2">
                    <InvitationArtwork template={heroRight} values={heroRight.sampleData} dimension="1080x1350" className="rounded-lg" />
                    <div className="mt-2 rounded-lg bg-forest py-1 text-center text-[9px] font-semibold text-ivory">
                      RSVP &amp; Directions
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ---------------- POPULAR CATEGORIES ---------------- */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold-700">Curated Occasions</p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-forest sm:text-4xl">
              Explore Popular Categories
            </h2>
          </div>
          <Link to="/categories" className="inline-flex items-center gap-1.5 text-sm font-medium text-forest hover:text-gold-700">
            View all 15 categories <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {categories.slice(0, 10).map((cat) => (
            <Link
              key={cat.id}
              to={`/templates?category=${cat.slug}`}
              className="group rounded-2xl border border-ivory-300 bg-white p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-gold hover:shadow-card"
            >
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: cat.accentColor }}
                aria-hidden="true"
              />
              <h3 className="mt-3 font-display text-base font-semibold text-forest group-hover:text-gold-700">
                {cat.name}
              </h3>
              <p className="mt-1 line-clamp-2 text-xs text-charcoal-muted">{cat.description}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* ---------------- FEATURED TEMPLATES ---------------- */}
      <section className="border-y border-ivory-300/70 bg-white/60">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold-700">Original Collection</p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-forest sm:text-4xl">
                Featured Invitation Designs
              </h2>
            </div>
            <Link to="/templates" className="inline-flex items-center gap-1.5 text-sm font-medium text-forest hover:text-gold-700">
              Browse all templates <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((tpl) => (
              <TemplateCard key={tpl.id} template={tpl} />
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- BENEFITS ---------------- */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold-700">Thoughtfully Built</p>
          <h2 className="mt-2 font-display text-3xl font-semibold text-forest sm:text-4xl">
            Stationery Beauty, Digital Simplicity
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: Palette, title: 'Curated Editing Fields', desc: 'Simply enter your names, date, venue, and optional photo — typography and spacing stay balanced automatically.' },
            { icon: Languages, title: 'Native Hindi Exports', desc: 'Craft bilingual or Hindi Devanagari invitations with crisp Noto Serif typography preserved in every PNG and JPG.' },
            { icon: Globe, title: 'Mobile Invitation Websites', desc: 'Publish a private /i/slug webpage with live countdown, photo gallery, schedule timeline, and Google Maps link.' },
            { icon: Smartphone, title: 'Guest RSVP Management', desc: 'Collect attendance, guest counts, and wishes right from your invitation link and manage them in your dashboard.' },
            { icon: ShieldCheck, title: 'Server-Verified Security', desc: 'Payments and downloads are verified server-side with HMAC signatures, Row Level Security, and signed private URLs.' },
            { icon: Share2, title: 'Ready for Every Platform', desc: 'Export in 1080×1920 story format or 1080×1350 feed format and share instantly on WhatsApp, Instagram, and Facebook.' },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="rounded-stationery border border-ivory-300 bg-white p-6 shadow-soft">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-forest-50 text-forest">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold text-forest">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- HOW IT WORKS ---------------- */}
      <section className="bg-forest text-ivory">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold-300">Four Simple Steps</p>
            <h2 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">How InviteCraft Works</h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { step: '01', title: 'Choose a Design', desc: 'Filter original templates by occasion, style, or English & Hindi support.' },
              { step: '02', title: 'Personalize & Preview', desc: 'Add event details, upload a photo, tweak palettes, and preview with live updates.' },
              { step: '03', title: 'Verify & Unlock', desc: 'Select Basic or Premium, sign in, and complete secure Razorpay checkout.' },
              { step: '04', title: 'Download or Publish', desc: 'Export watermark-free HD images or publish your mobile RSVP website.' },
            ].map((item) => (
              <div key={item.step} className="rounded-2xl border border-white/15 bg-white/5 p-6">
                <span className="font-display text-3xl font-semibold text-gold-300">{item.step}</span>
                <h3 className="mt-3 font-display text-xl font-semibold text-ivory">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ivory/75">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Button variant="gold" size="lg" onClick={() => navigate('/templates')}>
              <Download className="h-4 w-4" /> Start Customizing Free
            </Button>
          </div>
        </div>
      </section>

      {/* ---------------- PRICING ---------------- */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold-700">Simple Transparent Pricing</p>
          <h2 className="mt-2 font-display text-3xl font-semibold text-forest sm:text-4xl">
            Pay Only When You Are Ready to Share
          </h2>
          <p className="mt-2 text-sm text-charcoal-muted">One-time payment per invitation. No subscriptions or hidden fees.</p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={cn(
                'relative flex flex-col rounded-stationery border p-7 transition-shadow',
                plan.isFeatured
                  ? 'border-gold bg-forest text-ivory shadow-stationery'
                  : 'border-ivory-300 bg-white text-charcoal shadow-card',
              )}
            >
              {plan.isFeatured && (
                <Badge variant="gold" className="self-start mb-3">Most Complete</Badge>
              )}
              {plan.isFuture && (
                <Badge variant="rose" className="self-start mb-3">Coming Soon</Badge>
              )}
              <h3 className={cn('font-display text-2xl font-semibold', plan.isFeatured ? 'text-ivory' : 'text-forest')}>
                {plan.name}
              </h3>
              <p className={cn('mt-1.5 text-sm', plan.isFeatured ? 'text-ivory/80' : 'text-charcoal-muted')}>
                {plan.tagline}
              </p>
              <div className="mt-5 flex items-baseline gap-1">
                <span className={cn('font-display text-4xl font-semibold', plan.isFeatured ? 'text-gold-200' : 'text-forest')}>
                  {formatPrice(plan.pricePaise, plan.currency)}
                </span>
                <span className={cn('text-xs', plan.isFeatured ? 'text-ivory/70' : 'text-charcoal-subtle')}>
                  / invitation
                </span>
              </div>

              <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                {plan.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5">
                    <Check className={cn('mt-0.5 h-4 w-4 shrink-0', plan.isFeatured ? 'text-gold-300' : 'text-forest')} />
                    <span className={plan.isFeatured ? 'text-ivory/90' : 'text-charcoal-soft'}>{feat}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-7">
                {plan.isFuture || !plan.isActive ? (
                  <Button variant="outline" className="w-full" disabled>
                    Available in a Future Release
                  </Button>
                ) : (
                  <Button
                    variant={plan.isFeatured ? 'gold' : 'primary'}
                    className="w-full"
                    onClick={() => navigate('/templates')}
                  >
                    Choose {plan.name}
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- FAQ ---------------- */}
      <section className="border-t border-ivory-300 bg-white/60">
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold-700">Questions</p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-forest">Frequently Asked Questions</h2>
          </div>

          <div className="mt-8 space-y-3">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q} className="rounded-2xl border border-ivory-300 bg-white overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-medium text-forest"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown className={cn('h-5 w-5 shrink-0 text-gold-600 transition-transform', isOpen && 'rotate-180')} />
                  </button>
                  {isOpen && (
                    <div className="border-t border-ivory-200 px-5 py-4 text-sm leading-relaxed text-charcoal-muted">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
