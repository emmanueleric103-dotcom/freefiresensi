HEFGE v18 - ALL PAGES RECODED (Dec 22 2026)
You were right: v17 home still had old hero (Standard/Pro 1000 on top, new at bottom),
packages compare only had 2 panels, FAQ/guides still had old prices, download said v1.1.0.
v18 recodes EVERY page to: FREE watch 1 ad / PRO 500 + 5 free adjusts / REGENERATE 200.
Verified by grep: zero "Standard", zero 1000 price in all 20 HTML pages.

UPDATE BANNER FIX (home bringing update after updating):
Cause: old service worker cache (never bumped) served old app.js with old version,
and the banner also ran on the WEBSITE, not only in the app.
Fix: sw.js cache = hefge-v18, HTML/JS/CSS network-first, old caches deleted,
every page loads /app.js?v=18 + /styles.css?v=18 and registers SW with updateViaCache none,
update banner now ONLY inside native app (Capacitor), never on website home.
Version aligned everywhere: app.js 1.2.0, server 1.2.0 build 12, download page 1.2.0, package.json 1.2.0.

PAGES: home hero 3 buttons + 3 cards, packages REBUILT static 3 cards + 3 compare panels
(shows even before JS), FAQ/download/calculator/guides/about/terms all new prices,
footer + bottom nav REGEN on every page, sitemap dates + regenerate URL.
Backend engine, prices (0/50000/20000 kobo), password formats: UNTOUCHED.
adsense-config.js NOT in zip on purpose - your real Publisher ID in repo stays.

DEPLOY: unzip over HefgeWeb, git add, commit, push (one command in chat).
After deploy: open home + packages, hard refresh once. Banner should NOT show on website.
In app: if still below 1.2.0 it shows once, update from Download page, then it stops.
