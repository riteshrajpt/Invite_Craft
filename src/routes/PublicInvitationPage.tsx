import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  Lock,
  MapPin,
  Music,
  VolumeX,
  Share2,
  CheckCircle2,
  Copy,
} from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { InvitationArtwork } from '@/features/templates/InvitationArtwork';
import { Button } from '@/components/ui/Button';
import { Input, Label, Textarea, Badge } from '@/components/ui/Primitives';
import { toast } from '@/stores/toastStore';
import { buildFacebookShareUrl, buildWhatsAppShareUrl, formatDateReadable, isSafeHttpUrl } from '@/utils';

function useCountdown(dateStr: string) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const target = new Date(dateStr).getTime();
  if (Number.isNaN(target) || target <= now) return null;
  const diff = target - now;
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  const secs = Math.floor((diff / 1000) % 60);
  return { days, hours, mins, secs };
}

export function PublicInvitationPage() {
  const { slug } = useParams();
  const publishedInvitations = useAppStore((s) => s.publishedInvitations);
  const templates = useAppStore((s) => s.templates);
  const incrementPublishedViews = useAppStore((s) => s.incrementPublishedViews);
  const submitRsvp = useAppStore((s) => s.submitRsvp);

  const pub = publishedInvitations.find((p) => p.slug === slug && p.isPublished);
  const template = pub ? templates.find((t) => t.slug === pub.templateSlug) : undefined;
  const countdown = useCountdown(pub?.fieldValues.date ?? '');

  const [unlocked, setUnlocked] = useState(false);
  const [passInput, setPassInput] = useState('');
  const [musicOn, setMusicOn] = useState(false);
  const [audioCtx, setAudioCtx] = useState<AudioContext | null>(null);

  // RSVP state
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [attendanceStatus, setAttendanceStatus] = useState<'attending' | 'declined' | 'maybe'>('attending');
  const [guestCount, setGuestCount] = useState(2);
  const [message, setMessage] = useState('');
  const [rsvpSubmitted, setRsvpSubmitted] = useState(false);

  // Set noindex meta tag for privacy
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  useEffect(() => {
    if (slug && pub) incrementPublishedViews(slug);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const toggleGentleChime = () => {
    if (musicOn) {
      audioCtx?.close();
      setAudioCtx(null);
      setMusicOn(false);
      return;
    }
    try {
      const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const gain = ctx.createGain();
      gain.gain.value = 0.035;
      gain.connect(ctx.destination);
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 396;
      osc.connect(gain);
      osc.start();
      setAudioCtx(ctx);
      setMusicOn(true);
    } catch {
      toast('Audio not supported in this browser');
    }
  };

  if (!pub || !template) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-ivory p-6 text-center">
        <h1 className="font-display text-3xl font-semibold text-forest">Invitation Unavailable</h1>
        <p className="mt-2 max-w-sm text-sm text-charcoal-muted">
          This invitation website may be unpublished or the link may be incorrect.
        </p>
        <Link to="/" className="mt-6 text-sm font-medium text-gold-700 hover:underline">Return to InviteCraft</Link>
      </div>
    );
  }

  // Optional password gate
  if (pub.password && !unlocked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory p-4">
        <div className="w-full max-w-sm rounded-stationery border border-ivory-300 bg-white p-7 text-center shadow-stationery">
          <Lock className="mx-auto h-8 w-8 text-gold-600" />
          <h1 className="mt-3 font-display text-2xl font-semibold text-forest">Protected Invitation</h1>
          <p className="mt-1 text-xs text-charcoal-muted">Enter the passcode shared by your host.</p>
          <Input
            type="password"
            className="mt-4"
            placeholder="Passcode"
            value={passInput}
            onChange={(e) => setPassInput(e.target.value)}
          />
          <Button
            className="mt-4 w-full"
            onClick={() => {
              if (passInput === pub.password) setUnlocked(true);
              else toast('Incorrect passcode', undefined, 'error');
            }}
          >
            Open Invitation
          </Button>
        </div>
      </div>
    );
  }

  const shareUrl = window.location.href;
  const v = pub.fieldValues;

  const handleRsvp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim()) return;
    const saved = submitRsvp({
      slug: pub.slug,
      guestName,
      guestPhone,
      attendanceStatus,
      guestCount,
      message,
    });
    if (saved) {
      setRsvpSubmitted(true);
      toast('RSVP confirmed!', 'Thank you for responding.', 'success');
    }
  };

  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      {/* Subtle floating music toggle */}
      {pub.allowMusic && (
        <button
          type="button"
          onClick={toggleGentleChime}
          aria-label={musicOn ? 'Mute ambient chime' : 'Play ambient chime'}
          className="fixed bottom-5 right-5 z-30 flex h-12 w-12 items-center justify-center rounded-full border border-gold bg-forest text-gold-200 shadow-stationery"
        >
          {musicOn ? <Music className="h-5 w-5 animate-pulse" /> : <VolumeX className="h-5 w-5" />}
        </button>
      )}

      {/* Welcome Hero */}
      <section className="mx-auto max-w-2xl px-4 pt-10 pb-8 text-center">
        <Badge variant="gold" className="mb-3">{v.milestone || v.eventTitle}</Badge>
        <h1 className="font-display text-4xl font-semibold text-forest sm:text-5xl">{v.primaryNames}</h1>
        <p className="mt-3 text-sm leading-relaxed text-charcoal-muted sm:text-base">{v.message}</p>

        <div className="mx-auto mt-8 max-w-[330px]">
          <InvitationArtwork
            template={template}
            values={v}
            overrides={pub.styleOverrides}
            dimension="1080x1920"
            className="rounded-2xl"
          />
        </div>
      </section>

      {/* Countdown */}
      {countdown && (
        <section className="bg-forest py-10 text-ivory">
          <div className="mx-auto max-w-xl px-4 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.26em] text-gold-300">Counting Down To Our Day</p>
            <div className="mt-5 grid grid-cols-4 gap-3">
              {[
                ['Days', countdown.days],
                ['Hours', countdown.hours],
                ['Mins', countdown.mins],
                ['Secs', countdown.secs],
              ].map(([label, val]) => (
                <div key={String(label)} className="rounded-2xl border border-white/15 bg-white/5 py-4">
                  <div className="font-display text-3xl font-semibold text-gold-200">{String(val).padStart(2, '0')}</div>
                  <div className="mt-1 text-[10px] uppercase tracking-widest text-ivory/75">{label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Event Details & Maps */}
      <section className="mx-auto max-w-2xl px-4 py-12 space-y-6">
        <div className="rounded-stationery border border-ivory-300 bg-white p-6 shadow-card text-center space-y-3">
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-forest">
            <Calendar className="h-4 w-4 text-gold-600" /> {formatDateReadable(v.date)}
          </div>
          <div className="flex items-center justify-center gap-2 text-sm text-charcoal-muted">
            <Clock className="h-4 w-4 text-gold-600" /> {v.time}
          </div>
          <div className="pt-2">
            <p className="font-display text-xl font-semibold text-forest">{v.venue}</p>
            <p className="text-sm text-charcoal-muted">{v.address}</p>
          </div>
          {isSafeHttpUrl(v.mapsLink) && (
            <a
              href={v.mapsLink}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-sm font-medium text-ivory hover:bg-forest-600"
            >
              <MapPin className="h-4 w-4" /> Open in Google Maps
            </a>
          )}
        </div>

        {/* Schedule Timeline */}
        {pub.scheduleItems.length > 0 && (
          <div className="rounded-stationery border border-ivory-300 bg-white p-6 shadow-card">
            <h2 className="text-center font-display text-2xl font-semibold text-forest">Celebration Schedule</h2>
            <div className="mt-6 space-y-4">
              {pub.scheduleItems.map((item) => (
                <div key={item.id} className="border-l-2 border-gold pl-4">
                  <p className="font-semibold text-forest">{item.title}</p>
                  <p className="text-xs font-medium text-gold-700">{item.time}</p>
                  <p className="text-xs text-charcoal-muted">{item.location}</p>
                  {item.note && <p className="mt-0.5 text-xs italic text-charcoal-subtle">{item.note}</p>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Photo Gallery */}
        {pub.galleryImages.length > 0 && (
          <div className="rounded-stationery border border-ivory-300 bg-white p-6 shadow-card">
            <h2 className="text-center font-display text-2xl font-semibold text-forest">Memories</h2>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {pub.galleryImages.map((src, i) => (
                <img key={i} src={src} alt={`Celebration photo ${i + 1}`} className="aspect-square w-full rounded-xl object-cover" />
              ))}
            </div>
          </div>
        )}

        {/* RSVP Form */}
        {pub.allowRsvp && (
          <div className="rounded-stationery border border-ivory-300 bg-white p-6 shadow-card">
            <h2 className="text-center font-display text-2xl font-semibold text-forest">Kindly RSVP</h2>
            {rsvpSubmitted ? (
              <div className="mt-5 text-center py-6">
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-700" />
                <p className="mt-3 font-display text-xl text-forest">Thank you, {guestName}!</p>
                <p className="mt-1 text-sm text-charcoal-muted">Your response has been shared with the hosts.</p>
              </div>
            ) : (
              <form onSubmit={handleRsvp} className="mt-5 space-y-4">
                <div>
                  <Label htmlFor="rsvp-name">Your Full Name</Label>
                  <Input id="rsvp-name" required value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="Rohan Verma" />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="rsvp-phone">Phone (Optional)</Label>
                    <Input id="rsvp-phone" value={guestPhone} onChange={(e) => setGuestPhone(e.target.value)} placeholder="+91 98000 00000" />
                  </div>
                  <div>
                    <Label htmlFor="rsvp-count">Number of Guests</Label>
                    <Input id="rsvp-count" type="number" min={1} max={15} value={guestCount} onChange={(e) => setGuestCount(Number(e.target.value))} />
                  </div>
                </div>
                <div>
                  <Label>Attendance</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['attending', 'maybe', 'declined'] as const).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setAttendanceStatus(status)}
                        className={`rounded-xl border py-2.5 text-xs font-semibold capitalize transition-colors ${
                          attendanceStatus === status ? 'border-forest bg-forest text-ivory' : 'border-ivory-300 bg-white text-forest'
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <Label htmlFor="rsvp-msg">Wishes or Dietary Note</Label>
                  <Textarea id="rsvp-msg" rows={2} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Can't wait to celebrate with you!" />
                </div>
                <Button type="submit" size="lg" className="w-full">Send RSVP</Button>
              </form>
            )}
          </div>
        )}

        {/* Share bar */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <a
            href={buildWhatsAppShareUrl(`You're warmly invited to ${v.primaryNames}!`, shareUrl)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-emerald-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-800"
          >
            <Share2 className="h-4 w-4" /> WhatsApp
          </a>
          <a
            href={buildFacebookShareUrl(shareUrl)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-forest/25 bg-white px-5 py-2.5 text-sm font-medium text-forest hover:bg-forest-50"
          >
            Facebook
          </a>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              navigator.clipboard?.writeText(shareUrl);
              toast('Link copied to clipboard');
            }}
          >
            <Copy className="h-4 w-4" /> Copy Link
          </Button>
        </div>

        <p className="pt-8 text-center text-xs text-charcoal-subtle">
          Crafted with <Link to="/" className="font-semibold text-forest hover:underline">InviteCraft</Link> · Private invitation link (not indexed by search engines)
        </p>
      </section>
    </div>
  );
}
