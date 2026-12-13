HEFGE SEO - BACKUP FIRST
1. BACKUP: git status; git branch backup-before-seo; git checkout -b seo; git add -A; git commit -m 'backup before SEO'
2. DEPLOY: unzip -o hefge-seo.zip in /storage/emulated/0/HefgeWeb (overwrites public/*.html, public/app.js, src/index.js, adds public/sitemap.xml, robots.txt, 5 new pages)
3. git add public src; git commit -m 'SEO: titles, canonical, OG, JSON-LD, sitemap, robots, 5 new pages'; git push
4. TEST (do not skip): Home loads, Packages loads, Customize preview works, Register -> Login -> My Account works, Paystack test payment, Admin login, /sitemap.xml, /robots.txt, /free-fire-sensitivity-calculator, /best-free-fire-sensitivity-android, /free-fire-headshot-settings, /free-fire-sensitivity-guide, /about
5. GOOGLE SEARCH CONSOLE: Add property https://freefiresensitivity.hefge.cloud/ , submit sitemap https://freefiresensitivity.hefge.cloud/sitemap.xml , Request Indexing for / and 5 new pages.
WHAT DID NOT CHANGE: src/index.js API logic (Paystack, auth, orders, admin, engine v3) untouched except SPA map + sitemap/robots headers. public/app.js untouched (login fix + engine v3). public/styles.css untouched. No DB change.
REMAINING: 1) Add real OG image at /og-cover.png (1200x630) and update OG tags to point to it - currently no image file, so OG image is omitted to avoid broken image. 2) Submit to Search Console (cannot be done from code). 3) No ranking guaranteed.
