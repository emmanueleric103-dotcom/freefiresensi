HEFGE v30 - GOOGLE SEARCH CONSOLE FIX
=======================================

SCREENSHOT MEANING
Validation started 12/26/26, Pending 6, Failed 0.
The 6 URLs are private/API pages:
- /api/app/version
- /admin
- /account
- /register
- /login.html
- /login
They must NOT be indexed.

OLD PROBLEM
robots.txt blocked Google from crawling private pages.
Google could not read their noindex tags.
Worker sitemap was old and missing 4GB RAM + Infinix pages.

FIX
- Private pages crawlable again so Google can read noindex
- X-Robots-Tag noindex header on login/register/account/admin/adjust
- API JSON sends X-Robots-Tag noindex
- /api/app/version allowed for crawl, other /api/ still blocked
- .html URLs 301 redirect to clean URLs, query preserved
- Sitemap synced: 15 public URLs, lastmod 2026-12-26
- Public sitemap and Worker sitemap now match

AFTER DEPLOY IN SEARCH CONSOLE
1. Sitemaps: submit sitemap.xml again. Discovered should become 15.
2. URL Inspection + Request Indexing only public pages:
   / , /customize , /packages , /regenerate ,
   /free-fire-sensitivity-calculator , /download
   Then guide/trend pages next day if quota finishes.
3. Do NOT request indexing for login/register/account/admin/api.
4. Private URLs should move to Excluded by noindex. That is correct.
5. Wait several days. Pending is normal.
