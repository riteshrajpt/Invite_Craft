import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Heart, SlidersHorizontal, X } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { TemplateCard } from '@/features/templates/TemplateCard';
import { Input, EmptyState } from '@/components/ui/Primitives';
import { Button } from '@/components/ui/Button';
import type { InvitationStyle } from '@/types';
import { getStyleLabel } from '@/utils';

const STYLES: InvitationStyle[] = [
  'minimal', 'royal', 'traditional_indian', 'modern', 'floral', 'luxury', 'cartoon', 'rustic', 'festive',
];

export function TemplatesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const allTemplates = useAppStore((s) => s.templates);
  const allCategories = useAppStore((s) => s.categories);
  const favorites = useAppStore((s) => s.favorites);
  const templates = useMemo(() => allTemplates.filter((t) => t.isPublished), [allTemplates]);
  const categories = useMemo(() => allCategories.filter((c) => c.isActive), [allCategories]);

  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') ?? 'all');
  const [selectedStyle, setSelectedStyle] = useState<string>(searchParams.get('style') ?? 'all');
  const [selectedLang, setSelectedLang] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'featured' | 'name' | 'price-asc'>('featured');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = templates.filter((t) => {
      if (onlyFavorites && !favorites.includes(t.id)) return false;
      if (selectedCategory !== 'all' && t.categorySlug !== selectedCategory) return false;
      if (selectedStyle !== 'all' && t.style !== selectedStyle) return false;
      if (selectedLang === 'hi' && !t.supportedLanguages.includes('hi') && !t.supportedLanguages.includes('en-hi')) return false;
      if (selectedLang === 'en' && !t.supportedLanguages.includes('en') && !t.supportedLanguages.includes('en-hi')) return false;
      if (q) {
        const hay = `${t.name} ${t.subtitle} ${t.categoryName} ${t.style} ${t.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'name') return [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.basePricePaise - b.basePricePaise);
    return [...list].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
  }, [templates, query, selectedCategory, selectedStyle, selectedLang, sortBy, onlyFavorites, favorites]);

  const clearFilters = () => {
    setQuery('');
    setSelectedCategory('all');
    setSelectedStyle('all');
    setSelectedLang('all');
    setOnlyFavorites(false);
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold-700">Template Gallery</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-forest sm:text-4xl">
          Original Digital Invitations
        </h1>
        <p className="mt-2 text-sm text-charcoal-muted sm:text-base">
          Select any design to customize text, photos, colors, and Hindi or English typography — free to preview.
        </p>
      </div>

      {/* Filters bar */}
      <div className="mt-8 rounded-stationery border border-ivory-300 bg-white p-4 shadow-soft sm:p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-subtle" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search wedding, puja, Hindi, royal..."
              className="pl-10"
              aria-label="Search templates"
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Filter by category"
            className="min-h-[44px] rounded-xl border border-ivory-300 bg-white px-3 text-sm text-charcoal md:col-span-2"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>{c.name}</option>
            ))}
          </select>

          <select
            value={selectedStyle}
            onChange={(e) => setSelectedStyle(e.target.value)}
            aria-label="Filter by style"
            className="min-h-[44px] rounded-xl border border-ivory-300 bg-white px-3 text-sm text-charcoal md:col-span-2"
          >
            <option value="all">All Styles</option>
            {STYLES.map((s) => (
              <option key={s} value={s}>{getStyleLabel(s)}</option>
            ))}
          </select>

          <select
            value={selectedLang}
            onChange={(e) => setSelectedLang(e.target.value)}
            aria-label="Filter by language"
            className="min-h-[44px] rounded-xl border border-ivory-300 bg-white px-3 text-sm text-charcoal md:col-span-2"
          >
            <option value="all">All Languages</option>
            <option value="en">English</option>
            <option value="hi">Hindi Ready</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'featured' | 'name' | 'price-asc')}
            aria-label="Sort templates"
            className="min-h-[44px] rounded-xl border border-ivory-300 bg-white px-3 text-sm text-charcoal md:col-span-2"
          >
            <option value="featured">Sort: Featured</option>
            <option value="name">Sort: A–Z</option>
            <option value="price-asc">Sort: Price</option>
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-ivory-200 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOnlyFavorites((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                onlyFavorites ? 'border-rose-deep bg-rose-blush text-red-800' : 'border-ivory-300 text-charcoal-muted hover:text-forest'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${onlyFavorites ? 'fill-current' : ''}`} />
              Favorites ({favorites.length})
            </button>
            {(query || selectedCategory !== 'all' || selectedStyle !== 'all' || selectedLang !== 'all' || onlyFavorites) && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-gold-700 hover:bg-gold-50"
              >
                <X className="h-3.5 w-3.5" /> Reset filters
              </button>
            )}
          </div>
          <p className="text-xs text-charcoal-muted">
            Showing <span className="font-semibold text-forest">{filtered.length}</span> templates
          </p>
        </div>
      </div>

      {/* Results grid */}
      <div className="mt-8">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<SlidersHorizontal className="h-6 w-6" />}
            title="No matching templates found"
            description="Try clearing a filter or exploring a different occasion category."
            action={<Button onClick={clearFilters}>Show All Templates</Button>}
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((template) => (
              <TemplateCard key={template.id} template={template} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
