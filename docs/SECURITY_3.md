# Security — Threat Model
Assume attacker inspects frontend, modifies requests, calls APIs directly, replays webhooks.
- Prices: always from DB in /api/orders. Frontend price ignored.
- Payment: never unlock on redirect, screenshot, frontend JS, or client-supplied reference. Only after server verifyTransaction() success + amount/currency/order match.
- IDOR: /api/me/results/:id checks user_id = token user. Admin routes check admin JWT + role.
- Auth: PBKDF2 120k, HMAC JWT, exp 24h. Rate limit login 10/5min, admin login 5/5min, engine 30/min.
- SQL injection: all queries parameterized.
- XSS: CSP headers, esc() in frontend.
- CSRF: Bearer tokens, not cookies, + Origin check in production (add if you switch to cookies).
- Secrets: Cloudflare Secrets only. Masked in admin. Never in logs / GitHub / localStorage.
- Webhooks: signature verify, idempotency_key UNIQUE, duplicate rejected.
- Audit: all sensitive actions in audit_logs.
- No card data stored. Ever.
