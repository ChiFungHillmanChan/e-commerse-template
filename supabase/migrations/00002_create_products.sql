-- Migration: Create products table
-- Supports bilingual content, variants, SEO fields, and category association

CREATE TABLE products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_en varchar(255) NOT NULL,
  name_zh varchar(255),
  slug varchar(255) NOT NULL UNIQUE,
  description_en text,
  description_zh text,
  price numeric(10,2) NOT NULL,
  compare_at_price numeric(10,2),
  sku varchar(100),
  stock integer DEFAULT 0,
  category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  is_active boolean DEFAULT true,
  is_featured boolean DEFAULT false,
  images jsonb DEFAULT '[]'::jsonb,
  variants jsonb DEFAULT '[]'::jsonb,
  seo_title_en varchar(255),
  seo_title_zh varchar(255),
  seo_description_en text,
  seo_description_zh text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX idx_products_slug ON products(slug);
CREATE INDEX idx_products_category_id ON products(category_id);
CREATE INDEX idx_products_is_active ON products(is_active);
CREATE INDEX idx_products_is_featured ON products(is_featured);

CREATE TRIGGER set_products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
