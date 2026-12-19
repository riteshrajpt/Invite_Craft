import { Heart, Eye, Languages } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Template } from '@/types';
import { InvitationArtwork } from './InvitationArtwork';
import { Badge } from '@/components/ui/Primitives';
import { useAppStore } from '@/stores/appStore';
import { formatPrice, getStyleLabel, cn } from '@/utils';

export function TemplateCard({ template }: { template: Template }) {
  const favorites = useAppStore((s) => s.favorites);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const isFav = favorites.includes(template.id);
  const supportsHindi = template.supportedLanguages.includes('hi') || template.supportedLanguages.includes('en-hi');

  return (
    <article className="group flex flex-col overflow-hidden rounded-stationery border border-ivory-300/90 bg-white shadow-card transition-all duration-300 ease-luxe hover:-translate-y-1 hover:shadow-stationery">
      <div className="relative overflow-hidden bg-ivory-200/70 p-4 sm:p-5">
        <Link to={`/templates/${template.slug}`} className="block mx-auto max-w-[230px]" aria-label={`Preview ${template.name}`}>
          <div className="overflow-hidden rounded-xl shadow-stationery transition-transform duration-300 ease-luxe group-hover:scale-[1.02]">
            <InvitationArtwork
              template={template}
              values={template.sampleData}
              dimension="1080x1920"
            />
          </div>
        </Link>

        <button
          type="button"
          onClick={() => toggleFavorite(template.id)}
          aria-label={isFav ? `Remove ${template.name} from favorites` : `Add ${template.name} to favorites`}
          className={cn(
            'absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-sm transition-colors',
            isFav
              ? 'border-rose-deep bg-rose-blush text-red-700'
              : 'border-white/70 bg-white/85 text-charcoal-muted hover:text-red-700',
          )}
        >
          <Heart className={cn('h-4 w-4', isFav && 'fill-current')} />
        </button>

        {supportsHindi && (
          <div className="absolute left-3 top-3">
            <Badge variant="forest" className="shadow-sm">
              <Languages className="h-3 w-3" /> EN / हिंदी
            </Badge>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-gold-700">
              {template.categoryName} · {getStyleLabel(template.style)}
            </p>
            <h3 className="mt-1 font-display text-lg font-semibold leading-snug text-forest">
              <Link to={`/templates/${template.slug}`} className="hover:text-gold-700 transition-colors">
                {template.name}
              </Link>
            </h3>
          </div>
          <span className="shrink-0 rounded-full bg-ivory-200 px-2.5 py-1 text-xs font-semibold text-forest">
            {formatPrice(template.basePricePaise, template.currency)}
          </span>
        </div>

        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-charcoal-muted">
          {template.subtitle}
        </p>

        <div className="mt-4 flex items-center gap-2 pt-3 border-t border-ivory-200">
          <Link
            to={`/templates/${template.slug}`}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-forest/20 px-3.5 text-xs font-medium text-forest hover:bg-forest-50 transition-colors"
          >
            <Eye className="h-3.5 w-3.5" /> Preview
          </Link>
          <Link
            to={`/editor/${template.slug}`}
            className="inline-flex min-h-[38px] flex-1 items-center justify-center rounded-full bg-forest px-3.5 text-xs font-medium text-ivory hover:bg-forest-600 transition-colors"
          >
            Customize
          </Link>
        </div>
      </div>
    </article>
  );
}
