HEFGE v15 - FULL REBUILD, NOT A PATCH (Dec 16 2026)
WHY REBUILD: v13/v14 patched packages.html but app.js still built 3 cards FREE+STANDARD+PRO on Customize, and footers/FAQ/Terms/Calculator/Index still said Standard / N1000. Screenshots proved it. v15 deletes STANDARD everywhere and makes app.js single source of truth.

WHAT WAS RECHECKED - EVERY PAGE:
- app.js loadPacks RECREATED: only FREE + PRO N500. No STANDARD.
- app.js renderFreeOnly RECREATED: FREE shows ONLY General + Red Dot teaser, other 4 blurred, WATCH 1 AD button. Old leak (FREE showed all 6 + Download before ad) FIXED. PRO card = PAY PRO N500 only.
- index.html pricing RECREATED: FREE vs PRO N500.
- packages.html: via loadPacks, FREE + PRO N500 only.
- calculator.html: table RECREATED to 2 cols FREE vs PRO N500, body rows fixed to 3 cells.
- faq/terms/about/guide/headshot/best/4gb/infinix: pricing links, footers, DPI language fixed. Free DPI / Pro DPI (not Standard DPI).
- footers ALL pages: FREE - Watch 1 Ad / Pro - N500. SHOP links fixed. prod_basic links -> prod_pro (old links redirect).
- bottom nav ALL pages: HOME / PACKAGES / CUSTOMIZE / ADJUST / ACCOUNT. Adjust was forgotten before.
- adjust.html: kept, Free ad per adjust, Pro 5 server-counted adjusts. Now in nav + footer.
- HOW WE CALCULATED: Model uses phone pick, Refresh shows median + note we do NOT round 88 to 90, GPU strips ANGLE, Screen says browser CSS not inches + estimated from pick, Drag says Skipped - used Balanced (500ms default).
- sw.js: CACHE bumped v12 -> v15-rebuild. Old service worker was caching old app.js (cache-first) - this is why you kept seeing old page after deploy. v15 wipes it.
- sitemap: still 14 URLs, dates bumped to 2026-12-16. Adjust is noindex, NOT in sitemap (correct). robots Disallow /adjust kept.
- worker src/index.js: fallback PRO = 50000 kobo (N500). /api/adjust kept.

FORGOTTEN PAGES FOUND IN AUDIT: adjust not in nav, download Pro>Standard>Free, calculator 3-col table, index STANDARD panel, about pricing table, terms head, guide DPI Standard, headshot/best/4gb/infinix Standard links, footer SHOP Standard/Pro on login/register/admin/account/privacy. ALL fixed in v15.

DEPLOY:
cd /storage/emulated/0/HefgeWeb && rm -rf freefiresensi && git clone https://github.com/emmanueleric103-dotcom/freefiresensi.git freefiresensi && unzip -q -o /storage/emulated/0/Download/hefge-v15-rebuild.zip -d freefiresensi && cd freefiresensi && git config --global --add safe.directory /storage/emulated/0/HefgeWeb/freefiresensi && git add -A && git commit -m "v15: rebuild - delete STANDARD, FREE ad-gated + PRO 500 everywhere" && git push origin main

MUST STILL RUN ONCE IN D1:
UPDATE products SET price_kobo=50000, name='PRO' WHERE id='prod_pro';
If you skip this, D1 still charges N1000 even though site shows N500.

ADSENSE: Paste ca-pub-... in public/adsense-config.js + public/adjust.html. Until then placeholder + 15s timer lets you TEST, earns N0.

TEST AFTER DEPLOY (hard refresh - Chrome menu > hard reload, or clear site data - old SW can show old page):
1. Customize: ONLY FREE + PRO N500. No STANDARD. FREE shows 2 numbers only.
2. Packages: FREE + PRO N500 only.
3. Index: FREE vs PRO N500.
4. Bottom nav has ADJUST.
5. Adjust: Flying / Body / Shaking / Slow -> Preview -> Free ad 15s unlock OR Pro Order ID uses 1 of 5.