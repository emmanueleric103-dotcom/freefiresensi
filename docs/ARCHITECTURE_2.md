# Architecture
- Frontend: Vanilla HTML/CSS/JS in public/ (no build step, fast on Android, easy to edit in Termux)
- Backend: Single Cloudflare Worker src/index.js (Hono-style manual router, no heavy deps)
- DB: Cloudflare D1 SQLite, migrations/0001_init.sql + 0002_seed.sql
- Engine: src/lib/engine.js deterministic formula documented in code + README. Base + deviceOffset + dpi + refresh + RAM + style + weapon + finger + drag, clamp 0-200.
- Payments: src/lib/payments/payshark.js adapter interface, stub until docs.
- Auth: PBKDF2 + JWT.
- Storage: D1 only. No localStorage DB, no JSON file DB, no in-memory DB.
- Future: R2 for receipts, Queues for webhook retries — add only when needed.
