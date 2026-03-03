-- Migration: Create store_settings table
-- Key-value store for application configuration

CREATE TABLE store_settings (
  key varchar(255) PRIMARY KEY,
  value jsonb NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TRIGGER set_store_settings_updated_at
  BEFORE UPDATE ON store_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Insert default settings
INSERT INTO store_settings (key, value) VALUES
  ('store_name', '"My Store"'),
  ('currency', '"HKD"'),
  ('shipping_fee', '0'),
  ('free_shipping_threshold', 'null'),
  ('enable_stripe', 'true'),
  ('enable_alipay_hk', 'false'),
  ('enable_payme', 'false'),
  ('enable_fps', 'false');
