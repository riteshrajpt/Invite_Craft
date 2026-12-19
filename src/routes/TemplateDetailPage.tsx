import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Heart, Languages, Maximize2, Sparkles } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { InvitationArtwork } from '@/features/templates/InvitationArtwork';
import { TemplateCard } from '@/features/templates/TemplateCard';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Primitives';
import { formatPrice, getLanguageLabel, getStyleLabel } from '@/utils';

export function TemplateDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const templates = useAppStore((s) => s.templates);
  const favorites = useAppStore((s) => s.favorites);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);

  const template = templates.find((t) => t.slug === slug);
  const [previewLang, setPreviewLang] = useState<'en' | 'hi'>('en');
  const [paletteId, setPaletteId] = useState<string | undefined>(undefined);

  if (!template) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl text-forest">Template Not Found</h1>
        <p className="mt-2 text-sm text-charcoal-muted">This invitation design may have been moved or unpublished.</p>
        <Button className="mt-6" onClick={() => navigate('/templates')}>Back to Gallery</Button>
      </div>
    );
  }

  const isFav = favorites.includes(template.id);
  const values =
    previewLang === 'hi' && template.sampleDataHindi ? template.sampleDataHindi : template.sampleData;
  const recommended = templates
    .filter((t) => t.id !== template.id && t.isPublished)
    .sort((a, b) => Number(b.categorySlug === template.categorySlug) - Number(a.categorySlug === template.categorySlug))
    .slice(0, 3);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <Link to="/templates" className="inline-flex items-center gap-1.5 text-sm font-medium text-charcoal-muted hover:text-forest">
        <ArrowLeft className="h-4 w-4" /> Back to Template Gallery
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Large preview */}
        <div className="lg:col-span-6">
          <div className="rounded-stationery border border-ivory-300 bg-ivory-200/70 p-6 sm:p-10">
            <div className="mx-auto max-w-[360px]">
              <InvitationArtwork
                template={template}
                values={values}
                overrides={{
                  paletteId: paletteId ?? template.definition.palettes[0]?.id,
                  languageMode: previewLang,
                }}
                dimension={template.definition.defaultDimension}
                className="rounded-2xl"
              />
            </div>

            {template.sampleDataHindi && (
              <div className="mt-5 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewLang('en')}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                    previewLang === 'en' ? 'bg-forest text-ivory' : 'bg-white text-forest border border-ivory-300'
                  }`}
                >
                  English Preview
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewLang('hi')}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                    previewLang === 'hi' ? 'bg-forest text-ivory' : 'bg-white text-forest border border-ivory-300'
                  }`}
                >
                  हिंदी प्रीव्यू
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Details & CTAs */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="gold">{template.categoryName}</Badge>
              <Badge variant="outline">{getStyleLabel(template.style)}</Badge>
              <Badge variant="rose">
                <Languages className="h-3 w-3" /> {getLanguageLabel(template.supportedLanguages.includes('en-hi') ? 'en-hi' : template.supportedLanguages[0])}
              </Badge>
            </div>
            <h1 className="mt-3 font-display text-3xl font-semibold text-forest sm:text-4xl">
              {template.name}
            </h1>
            <p className="mt-2 text-base leading-relaxed text-charcoal-muted">{template.subtitle}</p>
          </div>

          <div className="flex items-baseline gap-2 border-y border-ivory-300 py-4">
            <span className="font-display text-3xl font-semibold text-forest">
              {formatPrice(template.basePricePaise, template.currency)}
            </span>
            <span className="text-xs text-charcoal-muted">Basic HD download · Upgrade to Premium (₹299) for RSVP website</span>
          </div>

          {/* Color palette preview */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-charcoal-muted">Preview Color Palettes</p>
            <div className="mt-2.5 flex flex-wrap gap-2.5">
              {template.definition.palettes.map((p) => {
                const active = (paletteId ?? template.definition.palettes[0]?.id) === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPaletteId(p.id)}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
                      active ? 'border-forest bg-forest-50 text-forest ring-2 ring-gold/40' : 'border-ivory-300 bg-white text-charcoal-muted'
                    }`}
                  >
                    <span className="h-4 w-4 rounded-full border border-black/10" style={{ backgroundColor: p.background }} />
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: p.accent }} />
                    {p.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Editable features */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-charcoal-muted">What You Can Personalize</p>
            <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {template.editableFeatures.map((feat) => (
                <li key={feat} className="flex items-center gap-2 text-sm text-charcoal-soft">
                  <Check className="h-4 w-4 text-gold-600 shrink-0" /> {feat}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center gap-2 text-xs text-charcoal-muted">
            <Maximize2 className="h-4 w-4 text-forest" />
            Supported HD Exports: {template.supportedDimensions.join(' px, ')} px (PNG &amp; JPG)
          </div>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <Button size="lg" variant="primary" className="flex-1" onClick={() => navigate(`/editor/${template.slug}`)}>
              <Sparkles className="h-4 w-4" /> Customize This Template
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => toggleFavorite(template.id)}
              aria-label={isFav ? 'Remove from favorites' : 'Save to favorites'}
            >
              <Heart className={`h-4 w-4 ${isFav ? 'fill-red-600 text-red-600' : ''}`} />
              {isFav ? 'Saved' : 'Favorite'}
            </Button>
          </div>

          <p className="text-xs text-charcoal-subtle">
            No account needed to start editing. Your draft saves automatically and unlocks watermark-free after verified payment.
          </p>
        </div>
      </div>

      {/* Recommended */}
      <section className="mt-16 border-t border-ivory-300 pt-12">
        <h2 className="font-display text-2xl font-semibold text-forest">You Might Also Love</h2>
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {recommended.map((tpl) => (
            <TemplateCard key={tpl.id} template={tpl} />
          ))}
        </div>
      </section>
    </div>
  );
}
