-- Migration: Create storage buckets and access policies
-- Public buckets for product images, category images, and store assets

-- Create storage buckets
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('product-images', 'product-images', true),
  ('category-images', 'category-images', true),
  ('store-assets', 'store-assets', true);

-- Public read access for all buckets
CREATE POLICY "Public read access for product images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'product-images');

CREATE POLICY "Public read access for category images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'category-images');

CREATE POLICY "Public read access for store assets"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'store-assets');

-- Authenticated users can upload to all buckets
CREATE POLICY "Authenticated upload for product images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'product-images');

CREATE POLICY "Authenticated upload for category images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'category-images');

CREATE POLICY "Authenticated upload for store assets"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'store-assets');

-- Authenticated users can update objects in all buckets
CREATE POLICY "Authenticated update for product images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'product-images');

CREATE POLICY "Authenticated update for category images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'category-images');

CREATE POLICY "Authenticated update for store assets"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'store-assets');

-- Authenticated users can delete objects in all buckets
CREATE POLICY "Authenticated delete for product images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'product-images');

CREATE POLICY "Authenticated delete for category images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'category-images');

CREATE POLICY "Authenticated delete for store assets"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'store-assets');
