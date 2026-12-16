HEFGE TRENDS UPGRADE v13 — 2026-12-16
What changed (SEO only, engine / Paystack / auth / DB / API untouched):
- NEW: public/free-fire-sensitivity-4gb-ram-headshot.html — /free-fire-sensitivity-4gb-ram-headshot
  From Google Trends Nigeria Past month: BREAKOUT query "free fire sensitivity for 4gb ram headshot"
  Starting ranges for 4GB RAM 60Hz: General 190-195, Red Dot 185-190, 2x 168-172, 4x 155-160, Sniper 100-115, Free Look 165-180, DPI Standard 480 / Pro 520, fire button 42-46%.
- NEW: public/free-fire-sensitivity-infinix-hot.html — /free-fire-sensitivity-infinix-hot
  From Google Trends: Infinix HOT = No.1 rising topic, itel Mobile also BREAKOUT.
  Table by variant: HOT 30 4GB 90Hz, HOT 30 8GB 90Hz, HOT 40 8GB 90Hz 6.78", HOT 50 4GB 120Hz, HOT 50 6-8GB 120Hz. Specs from GSMArena / manufacturer listings, with "check your variant" warning.
- UPDATED: public/sitemap.xml — added both URLs, priority 0.9, lastmod 2026-12-16
- UPDATED: public/robots.txt — Allow both new URLs
- UPDATED: footer GUIDES in all public/*.html — added links to both new pages for internal linking
- NOT changed: src/index.js, wrangler.toml (D1 ID 4a0af271-9673-438d-9e27-98d7ce8be410 kept), engine, Paystack, auth, packages, customize, account, admin, download, app.

Deploy (Termux, one paste):
cd /storage/emulated/0/HefgeWeb && rm -rf freefiresensi && unzip -q ~/Download/hefge-trends-upgrade-v13.zip -d freefiresensi && cd freefiresensi && git add -A && git commit -m "v13: add 4GB RAM headshot + Infinix HOT pages from Trends" && git push origin main
Then wait for Cloudflare Pages/Worker deploy to finish.

Verify:
- https://freefiresensitivity.hefge.cloud/free-fire-sensitivity-4gb-ram-headshot — shows 4GB table + FAQ
- https://freefiresensitivity.hefge.cloud/free-fire-sensitivity-infinix-hot — shows HOT 30/40/50 table + FAQ
- https://freefiresensitivity.hefge.cloud/sitemap.xml — shows both new URLs
- https://freefiresensitivity.hefge.cloud/robots.txt — shows Allow for both
Then in Google Search Console: Request Indexing for the 2 new URLs only (not whole site). Do not expect first page instantly — device pages take 2-8 weeks to be considered.
