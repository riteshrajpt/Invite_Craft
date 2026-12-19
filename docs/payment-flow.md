# InviteCraft — Razorpay Payment & Webhook Flow

1. **Order Creation (`create-order` Edge Function)**
   - Authenticates user JWT via Supabase Auth.
   - Verifies invitation ownership.
   - Fetches authoritative `price_paise` and `currency` from `public.plans` (rejects inactive/future plans such as `ultimate`).
   - Inserts a `pending` row in `public.orders`.
   - Calls Razorpay Orders API using server-only credentials (`RAZORPAY_KEY_ID` + `RAZORPAY_KEY_SECRET`).
2. **Checkout Launch (Frontend)**
   - Loads `https://checkout.razorpay.com/v1/checkout.js`.
   - Opens Razorpay Checkout with `order_id` returned by the server.
   - Never unlocks features on frontend success alone.
3. **Payment Verification (`verify-payment` Edge Function)**
   - Verifies HMAC-SHA256 signature (`razorpay_order_id|razorpay_payment_id`) with timing-safe comparison.
   - Fetches the authoritative payment object from Razorpay API and checks `order_id`, `amount`, `currency`, and `status`.
   - Invokes the atomic PostgreSQL RPC `fulfill_verified_order` (`service_role` only).
4. **Webhook Reconciliation (`razorpay-webhook` Edge Function)**
   - Verifies `x-razorpay-signature` against raw request body using `RAZORPAY_WEBHOOK_SECRET`.
   - Deduplicates deliveries using unique `provider_event_id` in `public.payment_events`.
   - Handles `payment.captured`, `order.paid`, `payment.failed`, and `refund.processed` (revokes entitlements on refund).
