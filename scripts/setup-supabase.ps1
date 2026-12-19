# ============================================================
# InviteCraft — Push Migrations, Secrets & Edge Functions
# Updated for Supabase CLI v3 (--remote and --yes flags).
# ============================================================

$ErrorActionPreference = "Stop"
$ProjectRef = "exrvfeqeqpyzufptnlum"

Write-Host "`n1) Pushing database migrations & seed data to REMOTE ($ProjectRef)..." -ForegroundColor Cyan
npx supabase db push --remote --yes
if ($LASTEXITCODE -ne 0) { throw "supabase db push failed (exit $LASTEXITCODE)" }

Write-Host "`n2) Setting server-only Razorpay secrets (Test Mode)..." -ForegroundColor Cyan
$RzpKeyId = Read-Host "Enter RAZORPAY_KEY_ID (default: rzp_test_UDoutNHSKbHqXX)"
if ([string]::IsNullOrWhiteSpace($RzpKeyId)) { $RzpKeyId = "rzp_test_UDoutNHSKbHqXX" }
$RzpKeySecretSecure = Read-Host "Enter RAZORPAY_KEY_SECRET (Test Mode secret)" -AsSecureString
$RzpWebhookSecretSecure = Read-Host "Enter RAZORPAY_WEBHOOK_SECRET (optional, press Enter to skip)" -AsSecureString
$AllowedOrigins = Read-Host "Enter ALLOWED_ORIGINS (default: http://localhost:5173)"
if ([string]::IsNullOrWhiteSpace($AllowedOrigins)) { $AllowedOrigins = "http://localhost:5173" }

$Bstr1 = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($RzpKeySecretSecure)
$RzpKeySecret = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($Bstr1)
[System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($Bstr1)

$Bstr2 = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($RzpWebhookSecretSecure)
$RzpWebhookSecret = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($Bstr2)
[System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($Bstr2)

if (-not [string]::IsNullOrWhiteSpace($RzpKeySecret)) {
  if ([string]::IsNullOrWhiteSpace($RzpWebhookSecret)) {
    npx supabase secrets set "RAZORPAY_KEY_ID=$RzpKeyId" "RAZORPAY_KEY_SECRET=$RzpKeySecret" "ALLOWED_ORIGINS=$AllowedOrigins" --yes
  } else {
    npx supabase secrets set "RAZORPAY_KEY_ID=$RzpKeyId" "RAZORPAY_KEY_SECRET=$RzpKeySecret" "RAZORPAY_WEBHOOK_SECRET=$RzpWebhookSecret" "ALLOWED_ORIGINS=$AllowedOrigins" --yes
  }
  if ($LASTEXITCODE -ne 0) { throw "supabase secrets set failed (exit $LASTEXITCODE)" }
} else {
  Write-Host "   Skipped secrets (empty RAZORPAY_KEY_SECRET)." -ForegroundColor Yellow
}

Write-Host "`n3) Deploying all 6 Edge Functions..." -ForegroundColor Cyan
npx supabase functions deploy create-order verify-payment check-order-status razorpay-webhook create-download-url submit-rsvp delete-account --yes
if ($LASTEXITCODE -ne 0) { throw "supabase functions deploy failed (exit $LASTEXITCODE)" }

Write-Host "`nAll done! Webhook URL for Razorpay Test Dashboard:" -ForegroundColor Green
Write-Host "https://$ProjectRef.supabase.co/functions/v1/razorpay-webhook" -ForegroundColor Yellow
