HEFGE v19 - REGENERATE PAY FIX + ALL PAGES RECODED (Dec 22 2026)
Includes everything in v18 (all pages Free/Pro500/Regen200, banner fix) PLUS:
PAY 200 FOREIGN KEY FIX: live D1 products table only had old prod_basic/prod_pro/prod_elite.
orders.product_id REFERENCES products(id), so prod_regenerate order failed.
Server now auto-creates/updates FREE, PRO, REGENERATE product rows before every order
and on /api/products. No manual D1 SQL for you. Tested with FK simulation:
before = FOREIGN KEY constraint failed, after = regen order 20000 + pro order 50000 saved.
Deploy same as v18. If you already deployed v18, this only changes src/index.js.
