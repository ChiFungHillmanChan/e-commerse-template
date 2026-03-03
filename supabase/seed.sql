-- Seed file: Demo data for e-commerce template
-- Categories, Products with HK pricing and bilingual content

-- ============================================================
-- Categories
-- ============================================================
INSERT INTO categories (id, name_en, name_zh, slug, description_en, description_zh, image_url, sort_order, is_active) VALUES
  ('a1000000-0000-0000-0000-000000000001', 'Electronics', '電子產品', 'electronics', 'Gadgets, accessories, and tech essentials', '各類電子產品及配件', 'https://placehold.co/800x600/1a1a2e/eee?text=Electronics', 1, true),
  ('a1000000-0000-0000-0000-000000000002', 'Clothing', '服裝', 'clothing', 'Stylish apparel for every occasion', '各類時尚服裝', 'https://placehold.co/800x600/16213e/eee?text=Clothing', 2, true),
  ('a1000000-0000-0000-0000-000000000003', 'Home & Living', '家居生活', 'home-living', 'Everything for a comfortable home', '打造舒適家居的一切所需', 'https://placehold.co/800x600/0f3460/eee?text=Home+Living', 3, true),
  ('a1000000-0000-0000-0000-000000000004', 'Food & Drinks', '食品飲料', 'food-drinks', 'Delicious treats and beverages', '各式美味食品及飲品', 'https://placehold.co/800x600/533483/eee?text=Food+Drinks', 4, true);

-- ============================================================
-- Products
-- ============================================================

-- Electronics
INSERT INTO products (name_en, name_zh, slug, description_en, description_zh, price, compare_at_price, sku, stock, category_id, is_active, is_featured, images, variants) VALUES
(
  'Wireless Bluetooth Earbuds',
  '無線藍牙耳機',
  'wireless-bluetooth-earbuds',
  'Premium wireless earbuds with active noise cancellation and 24-hour battery life.',
  '高級無線耳機，配備主動降噪功能及24小時續航電池。',
  399.00, 499.00, 'ELEC-001', 50,
  'a1000000-0000-0000-0000-000000000001',
  true, true,
  '["https://placehold.co/600x600/1a1a2e/eee?text=Earbuds+1", "https://placehold.co/600x600/1a1a2e/eee?text=Earbuds+2"]',
  '[{"name": "Black", "name_zh": "黑色", "sku": "ELEC-001-BK", "price": 399.00, "stock": 25}, {"name": "White", "name_zh": "白色", "sku": "ELEC-001-WH", "price": 399.00, "stock": 25}]'
),
(
  'USB-C Fast Charging Cable (2m)',
  'USB-C 快充線 (2米)',
  'usb-c-fast-charging-cable-2m',
  'Durable braided USB-C cable supporting 100W fast charging.',
  '耐用編織USB-C線材，支援100W快速充電。',
  78.00, NULL, 'ELEC-002', 200,
  'a1000000-0000-0000-0000-000000000001',
  true, false,
  '["https://placehold.co/600x600/1a1a2e/eee?text=USB-C+Cable"]',
  '[]'
);

-- Clothing
INSERT INTO products (name_en, name_zh, slug, description_en, description_zh, price, compare_at_price, sku, stock, category_id, is_active, is_featured, images, variants) VALUES
(
  'Classic Cotton T-Shirt',
  '經典純棉T恤',
  'classic-cotton-tshirt',
  'Soft 100% cotton t-shirt, perfect for everyday wear.',
  '柔軟100%純棉T恤，日常穿著的完美選擇。',
  158.00, 198.00, 'CLO-001', 120,
  'a1000000-0000-0000-0000-000000000002',
  true, true,
  '["https://placehold.co/600x600/16213e/eee?text=T-Shirt+1", "https://placehold.co/600x600/16213e/eee?text=T-Shirt+2"]',
  '[{"name": "S - Black", "name_zh": "S碼 - 黑色", "sku": "CLO-001-S-BK", "price": 158.00, "stock": 30}, {"name": "M - Black", "name_zh": "M碼 - 黑色", "sku": "CLO-001-M-BK", "price": 158.00, "stock": 30}, {"name": "L - Black", "name_zh": "L碼 - 黑色", "sku": "CLO-001-L-BK", "price": 158.00, "stock": 30}, {"name": "M - White", "name_zh": "M碼 - 白色", "sku": "CLO-001-M-WH", "price": 158.00, "stock": 30}]'
),
(
  'Lightweight Windbreaker Jacket',
  '輕便防風外套',
  'lightweight-windbreaker-jacket',
  'Water-resistant windbreaker jacket, packable and lightweight.',
  '防水防風外套，可收納輕便攜帶。',
  488.00, 588.00, 'CLO-002', 40,
  'a1000000-0000-0000-0000-000000000002',
  true, false,
  '["https://placehold.co/600x600/16213e/eee?text=Windbreaker"]',
  '[{"name": "M - Navy", "name_zh": "M碼 - 深藍", "sku": "CLO-002-M-NV", "price": 488.00, "stock": 20}, {"name": "L - Navy", "name_zh": "L碼 - 深藍", "sku": "CLO-002-L-NV", "price": 488.00, "stock": 20}]'
);

-- Home & Living
INSERT INTO products (name_en, name_zh, slug, description_en, description_zh, price, compare_at_price, sku, stock, category_id, is_active, is_featured, images, variants) VALUES
(
  'Ceramic Aroma Diffuser',
  '陶瓷香薰機',
  'ceramic-aroma-diffuser',
  'Elegant ceramic diffuser with LED mood lighting and auto shut-off.',
  '優雅陶瓷香薰機，配備LED氛圍燈及自動關閉功能。',
  328.00, 398.00, 'HOME-001', 35,
  'a1000000-0000-0000-0000-000000000003',
  true, true,
  '["https://placehold.co/600x600/0f3460/eee?text=Diffuser+1", "https://placehold.co/600x600/0f3460/eee?text=Diffuser+2"]',
  '[{"name": "White", "name_zh": "白色", "sku": "HOME-001-WH", "price": 328.00, "stock": 20}, {"name": "Grey", "name_zh": "灰色", "sku": "HOME-001-GR", "price": 328.00, "stock": 15}]'
),
(
  'Bamboo Desk Organiser',
  '竹製桌面收納架',
  'bamboo-desk-organiser',
  'Natural bamboo organiser with multiple compartments for a tidy workspace.',
  '天然竹製收納架，多格設計打造整潔工作空間。',
  198.00, NULL, 'HOME-002', 60,
  'a1000000-0000-0000-0000-000000000003',
  true, false,
  '["https://placehold.co/600x600/0f3460/eee?text=Desk+Organiser"]',
  '[]'
);

-- Food & Drinks
INSERT INTO products (name_en, name_zh, slug, description_en, description_zh, price, compare_at_price, sku, stock, category_id, is_active, is_featured, images, variants) VALUES
(
  'Hong Kong Milk Tea Gift Set',
  '港式奶茶禮盒裝',
  'hk-milk-tea-gift-set',
  'Authentic Hong Kong-style milk tea set with premium Ceylon tea and evaporated milk.',
  '正宗港式奶茶套裝，選用優質錫蘭紅茶及淡奶。',
  238.00, 288.00, 'FOOD-001', 80,
  'a1000000-0000-0000-0000-000000000004',
  true, true,
  '["https://placehold.co/600x600/533483/eee?text=Milk+Tea+Set"]',
  '[]'
),
(
  'Assorted Egg Tart Box (6 pcs)',
  '雜錦蛋撻禮盒 (6個裝)',
  'assorted-egg-tart-box-6pcs',
  'Freshly baked egg tarts in original, Portuguese, and matcha flavours.',
  '新鮮烘焙蛋撻，包含原味、葡撻及抹茶口味。',
  128.00, NULL, 'FOOD-002', 30,
  'a1000000-0000-0000-0000-000000000004',
  true, false,
  '["https://placehold.co/600x600/533483/eee?text=Egg+Tarts"]',
  '[]'
);
