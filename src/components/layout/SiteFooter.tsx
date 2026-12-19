import { Link } from 'react-router-dom';
import { BrandLogo } from './SiteHeader';

export function SiteFooter() {
  return (
    <footer className="border-t border-ivory-300 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <BrandLogo />
            <p className="max-w-xs text-sm leading-relaxed text-charcoal-muted">
              Modern digital stationery crafted for weddings, birthdays, housewarmings, and cherished celebrations in English &amp; Hindi.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-gold-700">Explore</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-charcoal-muted">
              <li><Link to="/templates" className="hover:text-forest">Template Gallery</Link></li>
              <li><Link to="/categories" className="hover:text-forest">Occasion Categories</Link></li>
              <li><Link to="/how-it-works" className="hover:text-forest">How It Works</Link></li>
              <li><Link to="/pricing" className="hover:text-forest">Pricing Plans</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-gold-700">Popular Occasions</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-charcoal-muted">
              <li><Link to="/templates?category=wedding" className="hover:text-forest">Wedding Invitations</Link></li>
              <li><Link to="/templates?category=engagement" className="hover:text-forest">Engagement &amp; Roka</Link></li>
              <li><Link to="/templates?category=griha-pravesh" className="hover:text-forest">Griha Pravesh</Link></li>
              <li><Link to="/templates?category=birthday" className="hover:text-forest">Birthday Invitations</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-gold-700">Policies &amp; Support</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-charcoal-muted">
              <li><Link to="/privacy" className="hover:text-forest">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-forest">Terms of Service</Link></li>
              <li><Link to="/refund-policy" className="hover:text-forest">Refund Policy</Link></li>
              <li><a href="mailto:support@invitecraft.app" className="hover:text-forest">support@invitecraft.app</a></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-ivory-200 pt-6 text-xs text-charcoal-subtle sm:flex-row">
          <p>© {new Date().getFullYear()} InviteCraft. Original digital invitation stationery.</p>
          <p>Test-mode Razorpay integration ready • Protected high-resolution exports</p>
        </div>
      </div>
    </footer>
  );
}
