HEFGE v14 — FREE (AdSense) + PRO ₦500 + ADJUST TOOL
====================================================
WHAT CHANGED (engine untouched):
- Packages: OLD Standard ₦500 + Pro ₦1,000 -> NEW FREE (Watch 1 AdSense ad) + PRO ₦500 (pay once, Paystack)
- Pro price in code: prod_pro fallback 100000 kobo -> 50000 kobo (₦500). Old Standard orders still open in My Account.
- NEW page: /adjust.html (noindex) — Adjust My Sensitivity tool
  * Pick 1 problem: Flying over enemy (-8/-6/-5/-4/-3/-4), Locking into body (+8/+6/+5/+4/+3/+4), Shaking (-4/-4/-6/-8/-8/-2), Too slow to turn (+10/+6/+4/+3/+2/+10). Clamped 0-200.
  * FREE: AdSense slot + 15s timer -> Unlock. Each new adjust needs a new ad view.
  * PRO: Paste PRO Order ID -> /api/adjust checks paid PRO order -> counts on server (D1 hefge_adjusts table, auto-created) -> 5 free adjusts total. After 5/5, watch ad or buy new Pro.
- NEW: /api/adjust GET + POST (server-side Pro counter). Table auto-creates on first call.
- NEW: /public/adsense-config.js — paste your AdSense Publisher ID there.
- Customize + Account: banners linking to /adjust.html
- Footer: FREE + Pro ₦500 everywhere. Sitemap UNCHANGED (14 URLs) — /adjust is noindex, not in sitemap.

ADSENSE SETUP (you said you will use AdSense):
1. AdSense > Account > copy Publisher ID ca-pub-XXXXXXXXXXXXXXXX
2. In Termux: edit public/adsense-config.js -> replace ca-pub-XXXXXXXXXXXXXXXX with your real ID.
   Also in public/adjust.html replace the 2x ca-pub-XXXXXXXXXXXXXXXX + XXXXXXXXXX slot with your real Publisher + Ad Slot IDs.
   If you use Auto Ads only, slot can stay XXXXX — Auto Ads will still fill.
3. Until you paste it, adjust.html shows AD PLACEHOLDER + 15s timer so you can TEST the flow. Placeholder earns ₦0 — that is honest, not a real ad.
4. AdSense pays per 1,000 views, not per 1 watch. With small traffic, Free+Ads earns very little. The Adjust Tool is the real value — it stops refund complaints.

D1 — MUST RUN ONCE (or Worker will still charge old ₦1,000 from DB):
In Cloudflare Dashboard > D1 > hefge-sensitivity-lab-db > Console, run:
  UPDATE products SET price_kobo=50000, name='PRO' WHERE id='prod_pro';
  SELECT id, name, price_kobo FROM products;
If products table is empty, Worker fallback already uses ₦500, so checkout still works.

DEPLOY (same fix as v13 — safe.directory + clone first):
cd /storage/emulated/0/HefgeWeb && rm -rf freefiresensi && git clone https://github.com/emmanueleric103-dotcom/freefiresensi.git freefiresensi && unzip -q -o /storage/emulated/0/Download/hefge-ads-adjust-v14.zip -d freefiresensi && cd freefiresensi && git config --global --add safe.directory /storage/emulated/0/HefgeWeb/freefiresensi && git add -A && git commit -m "v14: FREE AdSense + PRO 500 + Adjust Tool with 5 Pro adjusts" && git push origin main
NOTE: File name in Download is hefge-ads-adjust-v14.zip (not v13). If unzip says cannot find, run: ls /storage/emulated/0/Download/*v14*.zip

TEST:
1. /packages — shows FREE + PRO ₦500, not Standard/Pro 1000
2. /customize — banner shows FREE + PRO ₦500 + Adjust link
3. /adjust — type numbers, pick Flying, Preview, Free: Watch Ad 15s -> Unlock -> Copy works. Pro: paste a PAID PRO Order ID, Check shows 5 left, Use 1 -> shows 4 left.
4. Buy PRO ₦500 test with Paystack test / small live — order price should be ₦500, not ₦1,000. If it still shows ₦1,000, you forgot the D1 UPDATE above.
5. /sitemap.xml still 14 URLs. Do NOT request indexing for /adjust (noindex).
