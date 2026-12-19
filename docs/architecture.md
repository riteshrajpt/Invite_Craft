# InviteCraft — Architecture Overview

InviteCraft is a mobile-first Digital Invitation Maker SaaS built with React, Vite, TypeScript, Tailwind CSS, Zustand, TanStack Query, Framer Motion, and Supabase (PostgreSQL, Auth, Storage, Edge Functions).

## Directory Structure
- `src/components/ui` — Reusable accessible primitives (`Button`, `Badge`, `Card`, `Input`, `Textarea`, `Modal`, `Toaster`)
- `src/components/layout` — `SiteHeader`, `SiteFooter`, `PublicLayout`
- `src/data` — 15 categories, 3 configurable plans, and 12 original versioned invitation template definitions
- `src/features/templates` — `InvitationArtwork` live renderer (supporting all 12 distinct SVG/HTML designs + Hindi Devanagari fonts + watermarks) and `TemplateCard`
- `src/features/editor` — `canvasExporter.ts` high-resolution HTML5 Canvas 2D exporter (`1080×1920` and `1080×1350`, PNG & JPG)
- `src/routes` — Home, Gallery, Categories, Template Detail, Invitation Editor, Pricing, How It Works, Login, Checkout, Customer Dashboard, Public Invitation Website (`/i/:slug`), Admin Console, Policy pages
- `src/services` — `supabase.ts` client bootstrap and `payments.ts` Razorpay Checkout SDK loader + Edge Function callers
- `src/stores` — `appStore.ts` (persisted catalog, auth, guest draft claiming, idempotent payment state machine, websites, RSVPs, admin actions), `editorStore.ts` (undo/redo history, autosave), `toastStore.ts`
- `supabase/migrations` — Normalized PostgreSQL schema, RLS policies, Storage buckets, and seed data
- `supabase/functions` — Server-side Edge Functions (`create-order`, `verify-payment`, `razorpay-webhook`, `create-download-url`, `submit-rsvp`, `delete-account`)

## Live Cloud Mode vs. Local Preview Mode
When `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_RAZORPAY_KEY_ID` are omitted, the frontend automatically displays a **Local Preview Mode** banner and persists state in `localStorage` while enforcing the exact same watermarking, plan restrictions, and payment verification state machine. Connecting live credentials seamlessly enables Supabase Auth, PostgreSQL RLS, private Storage signed URLs, and Razorpay server-verified checkout.
