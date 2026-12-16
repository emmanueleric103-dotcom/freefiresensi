HEFGE v16 - BLUR ALL + 60s (Dec 16 2026)
FIXES YOUR LAST SCREENSHOTS:
1. OLD CARD DELETED: v15 added a new ad card BELOW the old YOUR FREE SENSITIVITY card. So you saw TWO cards - top old card showed all 6 + Download, bottom new card showed 2. v16 deletes the old card completely. Now there is ONLY ONE Free card.
2. BLUR ALL: No teaser numbers. All 6 - GENERAL, RED DOT, 2X, 4X, SNIPER, FREE LOOK - are blurred with ... until ad done. Before, General 180 + Red Dot 168 were visible. Now nothing is readable.
3. ADS TIME 60s: Was 15s everywhere. Now 60s in Customize Free unlock + Adjust Free unlock + adsense-config comment. Timer counts 60...0, then unblurs + shows Download.
4. WATCH BUTTON NOW WORKS: In v15 the button called window.hefgeWatchAdForFree but that function did not exist, so tap did nothing. v16 defines it: pushes AdSense, starts 60s countdown, then unblurs all 6 + shows DOWNLOAD FREE SETTINGS.
5. BOTTOM NAV: Screenshots show HOME / PACKAGES / CUSTOMIZE / ACCOUNT with NO ADJUST - that proves screenshots are OLD deploy, not v15/v16. v15+ nav is HOME / PACKAGES / CUSTOMIZE / ADJUST / ACCOUNT. After deploy you MUST hard refresh or old service worker shows old nav.
6. SW bumped to hefge-v16-blur60 to wipe old cache.

ADSENSE - WHAT TO PUT FOR WEBSITE URL:
In your screenshot AdSense asks Your site / Website. Type exactly:
https://freefiresensitivity.hefge.cloud
No trailing slash needed, no www. Payment country Nigeria is already correct - leave it. Tick I have read and accept, tap Start using AdSense.
Next: AdSense will give you a code snippet + ads.txt. Paste Publisher ID ca-pub-... into public/adsense-config.js + public/adjust.html. Until approval, placeholder + 60s timer lets you TEST, earns N0. Do NOT click your own ads - Google bans for that.

DEPLOY (same one-time Termux):
cd /storage/emulated/0/HefgeWeb && rm -rf freefiresensi && git clone https://github.com/emmanueleric103-dotcom/freefiresensi.git freefiresensi && unzip -q -o /storage/emulated/0/Download/hefge-v16-blur60.zip -d freefiresensi && cd freefiresensi && git config --global --add safe.directory /storage/emulated/0/HefgeWeb/freefiresensi && git add -A && git commit -m "v16: blur all 6, 60s ad, delete old free card, fix watch button" && git push origin main

TEST: Hard refresh. Customize > Generate > You should see ONLY 1 Free card, all 6 blurred, WATCH 1 AD (60s) button. Tap it > 60s countdown > all 6 unblur + Download appears. Adjust > same 60s.