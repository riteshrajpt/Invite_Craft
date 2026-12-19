# ============================================================
# InviteCraft — Configure LIVE Razorpay Secrets (Server-Only)
# Rotate any key secret previously shared in chat BEFORE running.
# ============================================================

$ErrorActionPreference = "Stop"
$ProjectRef = "exrvfeqeqpyzufptnlum"

Write-Host "`nConfigure LIVE Razorpay secrets on Supabase ($ProjectRef)" -ForegroundColor Cyan
Write-Host "WARNING: Rotate your live secret in Razorpay Dashboard first if it was ever pasted into chat/logs.`n" -ForegroundColor Yellow

$RzpKeyId = Read-Host "Enter LIVE RAZORPAY_KEY_ID (e.g. rzp_live_...)"
if ([string]::IsNullOrWhiteSpace($RzpKeyId) -or -not $RzpKeyId.StartsWith("rzp_live_")) {
  throw "Expected a live key ID starting with rzp_live_"
}

$RzpKeySecretSecure = Read-Host "Enter newly rotated LIVE RAZORPAY_KEY_SECRET" -AsSecureString
$RzpWebhookSecretSecure = Read-Host "Enter LIVE RAZORPAY_WEBHOOK_SECRET (from Razorpay Webhooks)" -AsSecureString
$ProdOrigin = Read-Host "Enter production domain for ALLOWED_ORIGINS (default: https://invitecraft-cyan.vercel.app)"
if ([string]::IsNullOrWhiteSpace($ProdOrigin)) {
  $ProdOrigin = "https://invitecraft-cyan.vercel.app"
}

$Bstr1 = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($RzpKeySecretSecure)
$RzpKeySecret = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($Bstr1)
[System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($Bstr1)

$Bstr2 = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($RzpWebhookSecretSecure)
$RzpWebhookSecret = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($Bstr2)
[System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($Bstr2)

if ([string]::IsNullOrWhiteSpace($RzpKeySecret)) {
  throw "RAZORPAY_KEY_SECRET is required"
}

$Origins = "http://localhost:5173,$ProdOrigin"

if ([string]::IsNullOrWhiteSpace($RzpWebhookSecret)) {
  npx supabase secrets set "RAZORPAY_KEY_ID=$RzpKeyId" "RAZORPAY_KEY_SECRET=$RzpKeySecret" "ALLOWED_ORIGINS=$Origins" --yes
} else {
  npx supabase secrets set "RAZORPAY_KEY_ID=$RzpKeyId" "RAZORPAY_KEY_SECRET=$RzpKeySecret" "RAZORPAY_WEBHOOK_SECRET=$RzpWebhookSecret" "ALLOWED_ORIGINS=$Origins" --yes
}
if ($LASTEXITCODE -ne 0) { throw "supabase secrets set failed" }

Write-Host "`nLIVE server-side secrets updated!" -ForegroundColor Green
Write-Host "Now set ONLY these PUBLIC variables in Vercel (never any secret):" -ForegroundColor Cyan
Write-Host "  VITE_APP_URL=$ProdOrigin"
Write-Host "  VITE_SUPABASE_URL=https://$ProjectRef.supabase.co"
Write-Host "  VITE_SUPABASE_ANON_KEY=sb_publishable_P30F9M5_ku8gNRxfadtsrQ_1FYzYwir"
Write-Host "  VITE_RAZORPAY_KEY_ID=$RzpKeyId"
Write-Host "`nWebhook endpoint to register in Razorpay LIVE Dashboard:" -ForegroundColor Cyan
Write-Host "  https://$ProjectRef.supabase.co/functions/v1/razorpay-webhook" -ForegroundColor Yellow
