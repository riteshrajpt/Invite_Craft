# InviteCraft — Setup Guide

## 1. Local Development
```bash
npm install
cp .env.example .env.local
npm run dev
```

## 2. Supabase Project Setup
1. Create a Supabase project (do not commit credentials).
2. Run the SQL migrations in order:
   - `supabase/migrations/20261219000001_initial_schema.sql`
   - `supabase/migrations/20261219000002_rls_and_storage.sql`
   - `supabase/migrations/20261219000003_seed_data.sql`
3. Configure Edge Function secrets (test mode):
   ```bash
   supabase secrets set RAZORPAY_KEY_ID=rzp_test_xxx RAZORPAY_KEY_SECRET=xxx RAZORPAY_WEBHOOK_SECRET=xxx ALLOWED_ORIGINS=http://localhost:5173
   ```
4. Deploy Edge Functions:
   ```bash
   supabase functions deploy create-order verify-payment razorpay-webhook create-download-url submit-rsvp delete-account
   ```
5. Register the webhook URL in Razorpay Dashboard (Test Mode): `https://<project-ref>.supabase.co/functions/v1/razorpay-webhook` for events `payment.captured`, `order.paid`, `payment.failed`, and `refund.processed`.

## 3. Verification Commands
```bash
npm run typecheck
npm run lint
npm run test
npm run build
```
