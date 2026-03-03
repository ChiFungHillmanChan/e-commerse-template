-- Migration: Create payments table
-- Supports Stripe, AlipayHK, PayMe, and FPS payment methods

CREATE TYPE payment_method AS ENUM (
  'stripe',
  'alipay_hk',
  'payme',
  'fps'
);

CREATE TYPE payment_status AS ENUM (
  'pending',
  'processing',
  'completed',
  'failed',
  'expired',
  'refunded'
);

CREATE TABLE payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  method payment_method NOT NULL,
  status payment_status DEFAULT 'pending',
  amount numeric(10,2) NOT NULL,
  currency varchar(10) DEFAULT 'HKD',
  provider_transaction_id varchar(255),
  qr_code_url text,
  provider_metadata jsonb,
  expires_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX idx_payments_order_id ON payments(order_id);
CREATE INDEX idx_payments_status ON payments(status);
CREATE INDEX idx_payments_provider_transaction_id ON payments(provider_transaction_id);

CREATE TRIGGER set_payments_updated_at
  BEFORE UPDATE ON payments
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
