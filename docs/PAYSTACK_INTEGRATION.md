# Paystack Integration - LIVE ONLY

Base: https://api.paystack.co
Mode: PAYSTACK_MODE=live
Secrets: PAYSTACK_LIVE_SECRET_KEY (sk_live_...), PAYSTACK_LIVE_PUBLIC_KEY (pk_live_...)
Initialize: POST /transaction/initialize - Bearer sk_live_...
Verify: GET /transaction/verify/:reference - fulfil only if data.status==success AND amount matches
Webhook: POST /api/payments/webhook/paystack - header x-paystack-signature = HMAC-SHA512(raw body, secret)
Callback: GET /api/payments/callback?reference=...
