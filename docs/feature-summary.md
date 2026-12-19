# InviteCraft — Feature Summary

- **Public Marketing Website**: Editorial stationery hero, 15 categories, featured original designs, benefits, how it works, DB-driven pricing, FAQ accordion, SEO metadata, `robots.txt`, `sitemap.xml`, and policy pages.
- **Template Gallery & Detail Pages**: Search, category/style/language filters, sorting, favorites, live Hindi/English preview toggle, palette preview switcher, and recommended alternatives.
- **12 Original Editable Templates**: 3 wedding, 2 birthday, 1 kids birthday, 1 engagement, 1 anniversary, 1 griha pravesh, 1 baby shower, 1 corporate, and 1 religious ceremony — each with bespoke SVG artwork, color palettes, and editable schema.
- **Desktop & Mobile Invitation Editor**: Live preview, undo/redo history, debounced guest draft autosave, Hindi Devanagari typography mode, photo upload/zoom/pan framing, schedule builder, website gallery uploader, zoom controls, full-screen preview, watermarked preview gating, and high-res Canvas 2D PNG/JPG export (`1080×1920` and `1080×1350`).
- **Supabase Backend & Security**: 18 normalized PostgreSQL tables, RLS on every table, Storage buckets, atomic payment fulfillment RPC, and 6 Edge Functions for orders, signature verification, idempotent webhooks, signed downloads, RSVPs, and account deletion.
- **Auth, Checkout, Dashboard & Admin**: Passwordless magic link login (+ Local Preview quick profiles), Razorpay test-mode checkout + receipt + failure/cancellation/refund handling, customer dashboard with RSVP table & website publish toggle, mobile-first `/i/:slug` invitation websites with countdown/maps/music/passcode/noindex, and role-protected admin console.

## Known Limitations & Production Configuration Remaining
- Live Supabase URL/anon key and Razorpay test/live credentials are not provisioned in this workspace; the app runs in clearly labeled **Local Preview Mode** until `.env.local` and Edge Function secrets are configured.
- The **Ultimate (₹499)** animated/video invitation plan is intentionally disabled as a future release until server-side video rendering is implemented.
- Open Graph prerendering for dynamic social link crawlers can be added at the CDN/edge layer when deploying to production.
