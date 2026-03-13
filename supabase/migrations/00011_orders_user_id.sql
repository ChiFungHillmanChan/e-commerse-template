-- Add user_id to orders for linking authenticated users
ALTER TABLE orders ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- Index for efficient lookups
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
