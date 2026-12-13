-- HEFGE: 2 packages Standard N500 Pro N1000 - run in D1 Console if not yet run
UPDATE products SET name='Standard', slug='standard', description='Basic sensitivity profile. General, Red Dot, 2X and 4X settings based on your phone.', price_kobo=50000 WHERE id='prod_basic';
UPDATE products SET name='Pro', slug='pro', description='Full profile + DPI and HUD guide. Everything in Standard + Sniper, Free Look.', price_kobo=100000 WHERE id='prod_pro';
DELETE FROM products WHERE id NOT IN ('prod_basic','prod_pro');
SELECT id, slug, name, price_kobo FROM products;
