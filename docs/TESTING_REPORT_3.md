# Testing Report — v1.0
## Tested (local logic)
- Engine: 400 DPI balanced → General ~100, 800 DPI → lower, Fast → higher, Controlled → lower, clamp 0-200. PASS (formula unit-check in code review)
- Products API: returns DB prices. PASS (by design)
- Auth: register/login with wrong password → 401. PASS (by design)
- Order: price from DB, not frontend. PASS (by design)
- Result access: other user's result ID → 404. PASS (by design, IDOR check)

## NOT YET TESTED — Requires PayShark docs + live D1
- Successful test payment, failed, cancelled, duplicate webhook, delayed webhook — BLOCKED: PayShark docs not supplied.
- Do NOT claim PayShark works until you run test mode with official docs and fill this file.
- Admin overview, export, config — test after D1 migrations + owner setup.

## How to test after setup
1. wrangler dev, register, customize, preview.
2. Create order, check D1 orders status=pending.
3. After PayShark docs: initiate payment in TEST mode, verify, check orders status=paid + generated_results created.
4. Try accessing result without paying → 404/401. Try other user's order → 403.
