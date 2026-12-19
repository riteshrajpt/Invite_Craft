import { useNavigate } from 'react-router-dom';
import { Palette, Eye, ShieldCheck, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export function HowItWorksPage() {
  const navigate = useNavigate();
  const steps = [
    { icon: Palette, num: '01', title: 'Browse Original Designs', desc: 'Pick from 12 bespoke templates covering weddings, engagements, birthdays, kids parties, housewarmings, anniversaries, corporate summits, and religious pujas.' },
    { icon: Eye, num: '02', title: 'Edit Without Signing Up', desc: 'Personalize event details in English or Hindi, upload photos, adjust zoom & framing, swap color palettes, and preview instantly with undo/redo support.' },
    { icon: ShieldCheck, num: '03', title: 'Secure Razorpay Checkout', desc: 'When your design looks just right, sign in to claim your draft, choose Basic (₹99) or Premium (₹299), and complete server-verified payment.' },
    { icon: Share2, num: '04', title: 'Export HD or Publish Website', desc: 'Download watermark-free 1080×1920 or 1080×1350 PNG/JPG files, or launch a mobile-first /i/slug invitation website with live countdown, maps, and RSVP management.' },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="text-center max-w-2xl mx-auto">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold-700">How It Works</p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-forest">From Idea to Shared Invitation in Minutes</h1>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
        {steps.map(({ icon: Icon, num, title, desc }) => (
          <div key={num} className="rounded-stationery border border-ivory-300 bg-white p-7 shadow-card">
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-forest text-gold-200">
                <Icon className="h-6 w-6" />
              </div>
              <span className="font-display text-3xl font-semibold text-gold/70">{num}</span>
            </div>
            <h2 className="mt-5 font-display text-2xl font-semibold text-forest">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">{desc}</p>
          </div>
        ))}
      </div>

      <div className="mt-12 text-center">
        <Button size="lg" onClick={() => navigate('/templates')}>Explore Templates</Button>
      </div>
    </div>
  );
}
