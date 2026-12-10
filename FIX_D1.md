# FIX for this exact error:
# binding DB of type d1 must have a valid `database_id` specified [code: 10021]
# + WARNING: Worker name mismatch - config "hefge-sensitivity-lab" vs CI expected "freefiresensi"

## What the log proved
- Assets uploaded OK: /index.html, /styles.css, /app.js
- Deploy failed ONLY because database_id is still the placeholder REPLACE_WITH_YOUR_D1_DATABASE_ID
- Worker name fixed in this V3: name = "freefiresensi" to match your Dashboard Worker.

## STEP 1 - Get your REAL D1 ID (2 minutes)
IF YOU HAVE NOT CREATED D1 YET:
  Cloudflare Dashboard > Storage & Databases > D1 > Create
  Name: hefge-sensitivity-lab-db
  Location: leave default
  Create -> On the database page, COPY the Database ID (long hex, looks like xxxxxxxx-xxxx-xxxx...)

IF YOU ALREADY CREATED D1:
  Dashboard > Storage & Databases > D1 > Tap your database (hefge-sensitivity-lab-db)
  On Overview page, COPY Database ID.
  OR in Termux: npx wrangler d1 list  (shows ID)

## STEP 2 - Paste ID into wrangler.toml (choose ONE way)

WAY A - On GitHub website (easiest on phone):
  Open repo > wrangler.toml > Pencil Edit
  Find: database_id = "REPLACE_WITH_YOUR_D1_DATABASE_ID"
  Replace ONLY the inside with your real ID, keep quotes:
  Example: database_id = "a1b2c3d4-1234-5678-90ab-cdef12345678"
  Commit.

WAY B - In Termux (one command, replace PASTE_ID_HERE with your real ID):
  cd your-repo
  sed -i 's/REPLACE_WITH_YOUR_D1_DATABASE_ID/PASTE_ID_HERE/' wrangler.toml
  grep database_id wrangler.toml
  git add wrangler.toml; git commit -m "fix: real D1 id + worker name freefiresensi"; git push

## STEP 3 - Redeploy
Cloudflare will auto-redeploy on push. Or Dashboard > Deployments > Redeploy.
This time it should say Success, not code 10021.

## STEP 4 - AFTER deploy succeeds, run migrations
  npx wrangler d1 migrations apply hefge-sensitivity-lab-db --remote
  npx wrangler d1 execute hefge-sensitivity-lab-db --remote --file=./migrations/0002_seed.sql

If you skip Step 4, site will load but API will say "no such table".
