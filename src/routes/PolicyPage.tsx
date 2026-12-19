export function PolicyPage({ type }: { type: 'privacy' | 'terms' | 'refund' }) {
  const content = {
    privacy: {
      title: 'Privacy Policy',
      updated: 'December 2026',
      sections: [
        ['Information We Collect', 'We collect your account email, optional profile details, invitation content you enter, uploaded celebration photos, payment references (never raw card/UPI credentials), and guest RSVP submissions for published invitation websites.'],
        ['How Data Is Protected', 'Private customer uploads and purchased exports are separated from public template assets using Row Level Security and short-lived signed URLs. Published invitation links use unguessable slugs and include noindex/nofollow headers by default.'],
        ['Your Rights & Deletion', 'You can edit, export, unpublish, or permanently delete your invitations and account data directly from your Dashboard Settings page.'],
      ],
    },
    terms: {
      title: 'Terms of Service',
      updated: 'December 2026',
      sections: [
        ['License to Use Designs', 'Each paid plan grants a personal, non-exclusive license to download and share your personalized invitation for the specific celebration created. Resale or redistribution of template artwork is prohibited.'],
        ['Pricing & Payments', 'All prices are authoritative server-side values stored in the InviteCraft database. Future plans marked Coming Soon cannot be purchased until live.'],
        ['Acceptable Content', 'Customers are responsible for ensuring uploaded photos and invitation messages are lawful and appropriately licensed.'],
      ],
    },
    refund: {
      title: 'Refund Policy',
      updated: 'December 2026',
      sections: [
        ['Free Preview Before Purchase', 'Because you can personalize and preview every template with a watermark prior to paying, digital downloads are generally final once unlocked and verified.'],
        ['Failed or Duplicate Payments', 'If a payment is debited by Razorpay but fails verification or is duplicated, our automated webhook reconciliation or support team will issue a full refund to the original payment method within 5–7 business days.'],
        ['Support Contact', 'For billing assistance with an order ID, email support@invitecraft.app.'],
      ],
    },
  }[type];

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold-700">Legal</p>
      <h1 className="mt-2 font-display text-4xl font-semibold text-forest">{content.title}</h1>
      <p className="mt-2 text-xs text-charcoal-subtle">Last updated: {content.updated}</p>
      <div className="mt-8 space-y-6 rounded-stationery border border-ivory-300 bg-white p-7 shadow-soft">
        {content.sections.map(([heading, body]) => (
          <section key={heading}>
            <h2 className="font-display text-xl font-semibold text-forest">{heading}</h2>
            <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">{body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
