-- Run in Cloudflare > D1 > hefge-sensitivity-lab-db > Console > paste + Run
-- If it says 'duplicate column name' for one line, ignore it - that column already exists.
ALTER TABLE orders ADD COLUMN paystack_reference TEXT;
