# InviteCraft — Deployment Guide

## Frontend (Vercel / Static Host)
- `vercel.json` is pre-configured with SPA rewrites, `X-Robots-Tag: noindex, nofollow` for `/i/*`, and strict security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`).
- Add **public** environment variables only:
  - `VITE_APP_URL`
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
  - `VITE_RAZORPAY_KEY_ID` (test key until launch approval)
- Build command: `npm run build` | Output directory: `dist`

## Backend (Supabase)
- Never expose `SUPABASE_SERVICE_ROLE_KEY`, `RAZORPAY_KEY_SECRET`, or `RAZORPAY_WEBHOOK_SECRET` to the frontend or Git.
- Promote your first admin account via SQL:
  ```sql
  update public.profiles set role = 'admin' where email = 'your-admin@domain.com';
  ```
- Keep Razorpay in **Test Mode** until you have manually tested capture, failure, refund, and webhook reconciliation end-to-end.
