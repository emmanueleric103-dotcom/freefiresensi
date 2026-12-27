HEFGE v31 - ADSENSE APPROVAL FIX
==================================

LIKELY BLOCKERS FOUND
- Placeholder Publisher ID ca-pub-XXXX on adjust/regenerate
- Missing ads.txt on freefiresensitivity subdomain
- AdSense code missing from home and guide pages
- Fake AD PLACEHOLDER + 60s timer unlock
- Privacy page had no AdSense cookie disclosure
- No public Contact page, support was behind login

FIX
- Real AdSense code ca-pub-6373216794790278 on 16 public pages
- ads.txt: google.com, pub-6373216794790278, DIRECT
- Free profile and free adjust unlock instantly, no fake ad timer
- Privacy AdSense cookie disclosure added
- Contact page added and linked in footer
- About pricing/payment corrected
- OG image FREE box now INSTANT
- Sitemap now 16 public URLs

BEFORE RESUBMIT
1. Confirm Publisher ID in AdSense matches pub-6373216794790278
2. Deploy v31
3. Open https://freefiresensitivity.hefge.cloud/ads.txt
4. Open home page and confirm site loads normally
5. Search Console: submit sitemap.xml, request indexing home + guides
6. Wait for Google to recrawl, ideally 2-7 days
7. AdSense: tick program policies box, then Resubmit
8. Do not create another AdSense account
