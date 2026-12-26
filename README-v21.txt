HEFGE v21 - PAYPAL INTERNATIONAL + PAYSTACK NIGERIA
====================================================

WHAT CHANGED
- PRO: Nigeria ₦500 Paystack / International $2.99 PayPal
- REGENERATE: Nigeria ₦200 Paystack / International $1.99 PayPal
- Customize, Regenerate and My Account pending orders now show payment choice.
- PayPal price is set on the Worker server. Browser cannot change $2.99/$1.99.
- Worker captures PayPal on server and verifies COMPLETED + USD amount + HEFGE order ID before unlock.
- Paid result generation is idempotent: double capture/callback will not duplicate result.
- Paystack callback/webhook now also verify NGN amount before unlock.
- Admin separates Paystack NGN revenue from PayPal USD revenue.
- Fixed Customize page loading app.js/bottom nav 3 times.
- Service worker cache bumped to hefge-v21-paypal; app.js?v=21.

CLOUDFLARE VARIABLES REQUIRED (Workers & Pages > freefiresensi > Settings)
Already seen in screenshot:
  PAYPAL_ENV = live
  PAYPAL_SECRET = encrypted
  PAYSTACK_LIVE_PUB... = encrypted
  PAYSTACK_LIVE_SEC... = encrypted

STILL REQUIRED if not already added above the screenshot:
  PAYPAL_CLIENT_ID = your PayPal app LIVE Client ID
Add it as Secret (or Variable). Do NOT send Client ID/Secret in chat.
After adding/changing any variable: Deploy / Retry deployment so Worker picks it up.

CHECK AFTER DEPLOY
Open: https://freefiresensitivity.hefge.cloud/api/payments/status
Expected: paystack_configured true, paypal_configured true, paypal_env live,
paypal_prices prod_pro 2.99 and prod_regenerate 1.99.

FIRST REAL TEST (IMPORTANT)
PayPal Nigeria receiving/checkout eligibility can still block a live merchant payment
even when the developer app exists. Test with a real international PayPal buyer if possible.
Do NOT test by paying yourself with the same PayPal account.
If PayPal button loads but approval/capture fails, screenshot the exact error text on the page
(not your secret) and send it. Order stays pending and nothing unlocks on failure.

WEBHOOK
Not added yet on purpose. Server capture verification unlocks immediately.
After live checkout works, add PayPal webhook + PAYPAL_WEBHOOK_ID for refunds/chargebacks/pending captures.

DEPLOY
Use the same one-time Termux unzip + git add/commit/push flow as v20.
Root directory in Cloudflare must stay EMPTY.
