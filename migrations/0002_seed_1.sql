-- Seed products + engine params + device profiles. Safe to re-run: INSERT OR IGNORE.
INSERT OR IGNORE INTO products (id, slug, name, description, price_kobo, currency, category, features_json, sort_order) VALUES
('prod_basic','basic','Basic Sensitivity Profile','One balanced profile tuned to your device, RAM and play style. Includes General, Red Dot, 2X, 4X, Sniper, Free Look, Fire Button and DPI guidance.', 150000, 'NGN', 'sensitivity', '["1 device profile","Balanced / Fast / Controlled styles","Copy + download","7-day re-access"]', 1),
('prod_pro','pro','Pro Sensitivity Profile','Our most popular. 3 variants (Fast, Balanced, Controlled) + weapon-specific tuning + HUD / finger layout recommendation.', 250000, 'NGN', 'sensitivity', '["3 variants","Weapon tuning","HUD + finger layout","Priority support","30-day re-access"]', 2),
('prod_elite','elite','Elite + Calibration','Pro + 1-on-1 calibration notes. Admin-reviewed device calibration for uncommon phones and tablets.', 450000, 'NGN', 'sensitivity', '["Everything in Pro","Admin-reviewed calibration","Tablet support","60-day re-access"]', 3);

INSERT OR IGNORE INTO engine_params (id, key, value_json) VALUES
('p1','base','{"general":100,"red_dot":105,"scope_2x":110,"scope_4x":115,"sniper":95,"free_look":120,"fire_button":52}'),
('p2','style_adjust','{"fast":{"general":14,"red_dot":12,"scope_2x":12,"scope_4x":10,"sniper":8,"free_look":10},"balanced":{"general":0,"red_dot":0,"scope_2x":0,"scope_4x":0,"sniper":0,"free_look":0},"controlled":{"general":-12,"red_dot":-10,"scope_2x":-10,"scope_4x":-8,"sniper":-6,"free_look":-8}}'),
('p3','weapon_adjust','{"smg":{"general":6,"red_dot":6},"rifle":{"general":2,"red_dot":2},"shotgun":{"general":8,"red_dot":4,"free_look":6},"sniper_rifle":{"sniper":-8,"scope_4x":-4},"all":{"general":0}}');

INSERT OR IGNORE INTO device_profiles (id, manufacturer, model, ram_gb, refresh_rate, base_dpi, calibration_json) VALUES
('dev_generic','Generic','Generic Android', 4, 60, 400, '{"note":"Fallback profile when exact model not found"}'),
('dev_tecno','Tecno','Spark Series', 4, 60, 360, '{"general_offset":-4}'),
('dev_infinix','Infinix','Hot Series', 4, 90, 360, '{"general_offset":-2}'),
('dev_samsung','Samsung','Galaxy A Series', 6, 90, 400, '{"general_offset":0}'),
('dev_xiaomi','Xiaomi','Redmi Note Series', 6, 120, 400, '{"general_offset":2}');
