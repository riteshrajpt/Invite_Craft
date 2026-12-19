import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';

export function CategoriesPage() {
  const allCategories = useAppStore((s) => s.categories);
  const allTemplates = useAppStore((s) => s.templates);
  const categories = useMemo(() => allCategories.filter((c) => c.isActive), [allCategories]);
  const templates = useMemo(() => allTemplates.filter((t) => t.isPublished), [allTemplates]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold-700">Occasions</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-forest sm:text-4xl">
          Every Celebration, Thoughtfully Designed
        </h1>
        <p className="mt-2 text-sm text-charcoal-muted sm:text-base">
          Browse all 15 invitation categories crafted for modern Indian and global celebrations.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => {
          const count = templates.filter((t) => t.categorySlug === cat.slug).length;
          return (
            <Link
              key={cat.id}
              to={`/templates?category=${cat.slug}`}
              className="group flex flex-col justify-between rounded-stationery border border-ivory-300 bg-white p-6 shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-gold hover:shadow-card"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className="h-3.5 w-3.5 rounded-full"
                    style={{ backgroundColor: cat.accentColor }}
                    aria-hidden="true"
                  />
                  <span className="rounded-full bg-ivory-200 px-2.5 py-0.5 text-[11px] font-medium text-charcoal-muted">
                    {count > 0 ? `${count} ready` : 'Coming soon'}
                  </span>
                </div>
                <h2 className="mt-4 font-display text-2xl font-semibold text-forest group-hover:text-gold-700">
                  {cat.name}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">{cat.description}</p>
              </div>
              <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-forest">
                Explore {cat.name} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
