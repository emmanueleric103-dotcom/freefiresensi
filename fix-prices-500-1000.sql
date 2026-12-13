-- Run in Cloudflare > D1 > hefge-sensitivity-lab-db > Console > Run
-- This is the REAL price. Frontend was showing 500/1000 but D1 was still 1500/2500.
-- Backend charges from D1, so D1 must be 50000 / 100000 kobo.

-- 1. Fix existing products (works even if name is still Basic)
UPDATE products SET name='Standard Sensitivity Profile', slug='standard', price_kobo=50000 WHERE id='prod_basic' OR slug='basic' OR slug='standard';
UPDATE products SET name='Pro Sensitivity Profile', slug='pro', price_kobo=100000 WHERE id='prod_pro' OR slug='pro';

-- 2. If products don't exist, create them
INSERT OR IGNORE INTO products (id, slug, name, description, price_kobo, features_json) VALUES ('prod_basic','standard','Standard Sensitivity Profile','General, Red Dot, 2X and 4X settings based on your phone.',50000,'[]');
INSERT OR IGNORE INTO products (id, slug, name, description, price_kobo, features_json) VALUES ('prod_pro','pro','Pro Sensitivity Profile','Full profile + DPI and HUD guide. Everything in Standard + Sniper, Free Look.',100000,'[]');

-- 3. Remove any old extra products (e.g. old Basic 1500 / Premium 2500 duplicates)
DELETE FROM products WHERE id NOT IN ('prod_basic','prod_pro');

-- 4. Check result - should show 2 rows: 50000 and 100000
SELECT id, slug, name, price_kobo, price_kobo/100 AS naira FROM products;

-- 5. OPTIONAL: cancel old wrong-price pending orders (1500 / 2500) so buyers don't pay wrong amount
-- Run this only if you want to clear them. Buyers will need to create fresh orders at 500/1000.
-- UPDATE orders SET status='cancelled' WHERE status='pending' AND price_kobo IN (150000, 250000);
