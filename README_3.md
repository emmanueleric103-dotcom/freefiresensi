# HEFGE Sensitivity Lab — Precision. Performance. Control.
Premium Free Fire sensitivity platform on Cloudflare Workers + D1 (permanent DB).

## What this is
- Real deterministic sensitivity engine (not random) — see src/lib/engine.js + docs/ARCHITECTURE.md
- Customer accounts, orders, paid results — all in D1, survives redeploys
- PayShark adapter — INTENTIONALLY NOT YET LIVE until you supply official PayShark docs. See docs/PAYSHARK_INTEGRATION.md
- Admin dashboard at /admin — owner created via setup token, no hardcoded credentials
- Mobile-first frontend in public/

## Quick start (Termux / Android friendly)
1. Read docs/DATABASE_SETUP.md FIRST — create D1 exactly as shown.
2. `npm install` (or in Termux: `pkg install nodejs` then `npm install`)
3. Copy `.dev.vars.example` to `.dev.vars` for local only. NEVER commit real secrets.
4. `npx wrangler d1 migrations apply hefge-sensitivity-lab-db --local`
5. `npx wrangler dev` — open http://localhost:8787
6. Deploy: `npx wrangler deploy` OR connect GitHub repo to Cloudflare Workers (see docs/DEPLOYMENT.md)

## Files
- wrangler.toml — Worker + D1 binding + Assets
- migrations/0001_init.sql — schema, migrations/0002_seed.sql — products + engine params
- src/index.js — API, src/lib/engine.js, auth.js, security.js, payments/payshark.js
- public/ — frontend
- docs/ — all guides

## Security
- Prices server-side only. Payment verification server-side only. No unlock on redirect/screenshot.
- Secrets in Cloudflare Secrets only, never in frontend / GitHub / logs.
- See docs/SECURITY.md
