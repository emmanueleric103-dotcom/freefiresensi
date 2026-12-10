# Admin Setup
No hardcoded admin exists.
1. Set secrets:
   npx wrangler secret put JWT_SECRET  (32+ random chars)
   npx wrangler secret put ADMIN_SETUP_TOKEN  (long random, keep private, share only with owner)
2. Deploy, go to /admin
3. In Setup section: paste ADMIN_SETUP_TOKEN, owner email, password min 12 chars → Create owner.
4. Login with owner email/password.
5. To add more admins: owner creates them directly in D1 or via future admin UI — never via hardcoded list.
6. To rotate setup token: `wrangler secret put ADMIN_SETUP_TOKEN` with new value.
7. If you lose owner password: set a new ADMIN_SETUP_TOKEN, delete old admin row via D1 console, re-run setup. Never store password in code.
