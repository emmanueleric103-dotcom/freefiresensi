# DATABASE SETUP — Exact Steps (matches your screenshots)
You are on the right screens. Do this in order. Do NOT use Pages Drag-and-Drop for this project — that is for static sites only and has no D1 backend. Use Workers + D1.

## STEP 1 — Create D1 Database (your first screenshot)
1. Cloudflare Dashboard > Storage & Databases > D1 > Create
2. Name: `hefge-sensitivity-lab-db`  (exactly this — wrangler.toml already uses it)
3. Data location: Leave default `Location:` selected (D1 auto-places closest region). Do NOT pick Jurisdiction unless you have a legal reason.
4. Tap Create. You will see the database page.
5. On that page, copy the **Database ID** (long hex). You need it in Step 2.

## STEP 2 — Connect D1 to the Worker
Option A — In wrangler.toml (recommended):
- Open wrangler.toml in GitHub / Termux
- Replace `REPLACE_WITH_YOUR_D1_DATABASE_ID` with the ID you copied
- Commit + push. Cloudflare Workers auto-redeploys if connected to GitHub.

Option B — Dashboard only (no code change):
- Workers & Pages > hefge-sensitivity-lab > Settings > Bindings > Add binding
- Type: D1 Database, Variable name: `DB`, Database: select hefge-sensitivity-lab-db, Save + Redeploy.

## STEP 3 — Run Migrations (creates tables, NEVER deletes data)
In Termux (after `git clone` + `npm install`):
```
npx wrangler d1 migrations apply hefge-sensitivity-lab-db --remote
npx wrangler d1 execute hefge-sensitivity-lab-db --remote --file=./migrations/0002_seed.sql
```
Or in Dashboard: D1 > hefge-sensitivity-lab-db > Console > paste migrations/0001_init.sql > Run, then paste 0002_seed.sql > Run.

Verify:
```
npx wrangler d1 execute hefge-sensitivity-lab-db --remote --command="SELECT name FROM sqlite_master WHERE type='table';"
```
You should see users, orders, payments, products, etc.

## STEP 4 — Why data survives redeploys
- D1 is a SEPARATE resource from the Worker. Deploying new code does NOT touch D1.
- Migrations only ADD tables/columns. Never run DROP TABLE in production.
- Backup: D1 > hefge-sensitivity-lab-db > Backups / Export. Also Admin > Export in /admin exports orders/users as JSON.
- Before any big change: `npx wrangler d1 export hefge-sensitivity-lab-db --remote --output=backup.sql` (or Dashboard export).

## STEP 5 — Create Owner Admin
1. Set secrets (see docs/ADMIN_SETUP.md):
```
npx wrangler secret put JWT_SECRET
npx wrangler secret put ADMIN_SETUP_TOKEN
```
2. Go to https://hefge.cloud/admin > fill Setup token + Owner email + password (min 12) > Create owner.
3. After first owner exists, setup is locked (returns 409).

## Troubleshooting
- `database_id mismatch` → you pasted wrong ID. Copy again from D1 page.
- Tables missing → migrations not applied. Re-run Step 3 with --remote.
- Worker shows 500 `DB is undefined` → Binding name must be exactly `DB`.
- Data disappeared after redeploy? It did NOT — you likely created a NEW D1 or used --local. Check Dashboard D1 list, ensure Worker binds to the ORIGINAL hefge-sensitivity-lab-db.
