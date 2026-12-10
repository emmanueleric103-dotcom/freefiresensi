# PayShark Integration — HONEST STATUS
STATUS: NOT YET IMPLEMENTED — WAITING FOR OFFICIAL DOCS.

## What we did NOT do
- We did NOT invent PayShark endpoints, params, webhook format, signature method, or verification rules.
- createCheckout() and verifyTransaction() in src/lib/payments/payshark.js return PAYSHARK_DOCS_MISSING (501) until docs supplied.
- Webhook handler REJECTS all webhooks until signature method is defined from docs.

## What is ready
- Order flow: pending order → payment row (unique reference) → checkout → server verify → paid → generated_results.
- Idempotency: payments.reference UNIQUE, payment_events.idempotency_key UNIQUE.
- Mode separation: PAYSHARK_MODE=test|live from env only, secrets from Cloudflare Secrets only.
- Admin config page shows masked status only, never secrets.

## What I need from you to finish PayShark
Send ONE of:
1. Official PayShark API docs link / PDF, OR
2. Screenshots of PayShark dashboard API section showing: Base URL (test + live), Create Checkout endpoint + example request/response, Verify endpoint + example, Webhook event example + signature header name + how to verify, Test keys format.
Do NOT send live secret keys in chat. Send docs only. You will paste keys yourself via `wrangler secret put`.

## After docs arrive
Fill ONLY the TODOs in src/lib/payments/payshark.js with values copied verbatim from docs, then test in TEST mode with PayShark test cards / test flow, then fill docs/TESTING_REPORT.md.
Never mark paid on redirect. Always verify server-side amount + currency + status + order reference.
