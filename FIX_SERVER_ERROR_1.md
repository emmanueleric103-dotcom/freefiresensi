# FIX: Server error on Create owner + Create user account
CAUSE: D1 tables do not exist yet.
Cloudflare Deploy does NOT auto-run migrations.
So SELECT FROM admin_users / INSERT INTO users crashes -> caught -> generic "Server error".

CHECK (in browser, 10 seconds):
  https://freefiresensi.emmanueleric103.workers.dev/api/health/db
  If migrated:false or tables:[] -> migrations never ran. This is your case.
  If migrated:true -> tables exist, send screenshot of that page.

FIX - Pick ONE:

A) Termux (fastest, one block):
  cd your-repo
  npx wrangler d1 migrations apply hefge-sensitivity-lab-db --remote
  # verify:
  npx wrangler d1 execute hefge-sensitivity-lab-db --remote --command="SELECT name FROM sqlite_master WHERE type='table';"
  # Should list users, admin_users, products, orders, etc.

B) Dashboard, no Termux login needed:
  Cloudflare Dashboard > Storage & Databases > D1 > hefge-sensitivity-lab-db > Console
  Open in GitHub: migrations/0001_init.sql -> Copy all -> Paste into Console -> Execute
  Then: migrations/0002_seed.sql -> Copy all -> Paste -> Execute
  Then reload /api/health/db - should show migrated:true, products:3

AFTER FIX:
  Go back to site > Admin > bottom form
  Same Setup Token, same Owner email, same Owner password (min 12) -> Create owner account
  Should now succeed and log you in. Then top form works for future logins.
  Same for user Create account - will now work.

DO NOT delete the D1 database. That would wipe everything.
V4 also fixes the error message: next time a table is missing it will say
"Database tables not created yet" instead of just "Server error".
