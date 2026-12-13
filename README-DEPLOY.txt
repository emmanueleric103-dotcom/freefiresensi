HEFGE V6 TrueFeel - CLEAN DEPLOY FIX
=====================================
WHY LAST ZIP FAILED:
- It had NO wrangler.toml, so Cloudflare did not know Worker name / D1 / assets.
- It had duplicate files app_1.js, customize_1.html, phones_1.js etc.
This ZIP is CLEAN: only 1 of each file + wrangler.toml included.

WHAT IS IN HERE:
- Engine v6 TrueFeel: Anchor 182 + small corrections (Speed + Screen + Grip + Style)
- 300 phones, verified clean, no nested list
- Phone OPTIONAL: if you don't see your phone, skip it, answer Speed + Screen
- wrangler.toml: name=freefiresensi, D1 hefge-sensitivity-lab-db (4a0af271...), assets=./public

DEPLOY (Termux, 1 time):
  cd /storage/emulated/0/HefgeWeb
  unzip -o /storage/emulated/0/Download/hefge-v6-clean-deploy.zip
  ls -1 | head -20
  # You MUST see wrangler.toml in the list. If not, STOP - you unzipped to wrong folder.
  git add -A
  git commit -m "v6 clean deploy fix + wrangler.toml"
  git push

THEN CHECK:
  Cloudflare Dashboard > Workers & Pages > freefiresensi > Deployments
  Wait for green check. If red, tap the deployment > View logs.
  Common errors and fix:
  - "wrangler.toml not found" = you unzipped to wrong folder. wrangler.toml must be next to src/ and public/
  - "D1 database not found" = D1 ID in wrangler.toml must match Dashboard > D1 > hefge-sensitivity-lab-db
  - "No such file src/index.js" = you deleted src/. Do not delete src/.

DO NOT DELETE wrangler.toml. DO NOT delete src/. DO NOT delete public/.
