# Deployment — GitHub → Cloudflare Workers (Android-friendly)
## Option 1 — GitHub connected (recommended)
1. Create GitHub repo `hefge-sensitivity-lab`, push this ZIP contents.
2. Cloudflare Dashboard > Workers & Pages > Create > Workers > Import Git repository > select repo.
3. Build: Framework preset = None / Workers, Build command = `npm install`, Deploy command = `npx wrangler deploy`
4. Bindings: Add D1 binding DB → hefge-sensitivity-lab-db (see DATABASE_SETUP.md)
5. Secrets: Workers > Settings > Variables > Add Secret for JWT_SECRET, ADMIN_SETUP_TOKEN, PAYSHARK_* (when docs arrive)
6. Custom domain: Workers > Settings > Domains > Add hefge.cloud (DNS already on Cloudflare)
7. Push to GitHub = auto redeploy. D1 data untouched.

## Option 2 — Termux CLI
```
pkg install nodejs git -y
git clone <your-repo>
cd hefge-sensitivity-lab
npm install
npx wrangler login
npx wrangler d1 migrations apply hefge-sensitivity-lab-db --remote
npx wrangler deploy
```

## Pages Drag-and-Drop — DO NOT USE for this project
Your second screenshot (Pages Get started > Drag and drop) is for static HTML only. It has no Worker API, no D1, no payments. Use Workers import above instead.
