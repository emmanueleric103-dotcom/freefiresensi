HEFGE v17 - REGENERATE (Dec 22 2026)
CONTINUED FROM v16. Same design. Targeted fixes only. Engine + password formats untouched.

WHAT IS NEW
1. REGENERATE ₦200 (/regenerate.html + REGEN in bottom nav + top nav):
   User types OLD numbers + DPI/fire/phone optional, picks ONE problem
   (flying / body / shaking / slow) + severity (small/normal/strong),
   previews with new numbers BLURRED (only up/down shown, no leak),
   then unlocks 3 ways: Pay ₦200 Paystack / Use 1 Pro adjust / Free = Adjust Tool watch ad.
   After Paystack, returns to /regenerate.html and shows result. Saved in My Account.
   Server calcRegenerate() corrects the user's OWN old numbers (same deltas as Adjust Tool, scaled by severity). DPI/fire corrected too.
2. PRICE LOCKED ON SERVER: FREE ₦0 / PRO ₦500 / REGENERATE ₦200 only.
   /api/products returns only these 3. Create-order ignores D1/browser price.
   Old pending PRO orders saved at ₦1,000 are repriced to ₦500 before Paystack.
   Standard/Basic orders are rejected with a clear message. Old paid Standard results still open.
3. PACKAGES + HOME: 3 cards FREE / PRO ₦500 / REGENERATE ₦200. Customize summary fixed (was Standard/Pro ₦1,000).
   SEO pages, About, Terms price mentions updated.
4. PRO ADJUST BUG FIXED: /api/adjust POST re-read request.json() after body was already parsed, so order_id arrived empty and Pro adjusts failed. Now uses parsed body. Adjust GET unbound query removed. Ownership check added when signed in.
5. ADMIN USERS + LAST SEEN: users.last_seen_at added automatically (no migration to run).
   Updated on register, login, My Account load. Admin shows Users list: email, joined, last seen, paid/orders, last order.
6. NAV: HOME / PACKAGES / CUSTOMIZE / REGEN / ACCOUNT. Adjust still linked from Account, Customize result, Regenerate.
   Clean routes /regenerate and /adjust added. SW cache hefge-v17-regenerate. App version 1.2.0 build 12 (old APK shows update banner).
7. adjust.html duplicate script after </html> removed.

TESTED (mock D1 + mock Paystack, all PASS):
products 0/50000/20000, standard rejected, pro order 500, old pending 1000 repriced to 500,
pro callback -> account, pro result, adjusts 5 -> 4 via POST, regen order 200,
regen callback -> regenerate page, body correction 182->190 / 176->182 / 88->91 / DPI 450->470,
admin users last_seen + paid count, login still works.

DEPLOY: upload whole folder to GitHub (src/index.js + public/*), Cloudflare redeploys.
No new secrets. No D1 migration to run by hand. Hard refresh once after deploy (old SW).
CHECK AFTER DEPLOY: /packages shows 3 cards, /regenerate opens, bottom nav shows REGEN,
Admin shows Users // Last Seen, test Pro payment shows ₦500 on Paystack (not ₦1,000).
