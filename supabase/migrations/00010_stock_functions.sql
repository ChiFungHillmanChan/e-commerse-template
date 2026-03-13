-- Function: Atomic order creation with stock validation
-- Called via supabase.rpc('create_order_with_stock_check', {...})
CREATE OR REPLACE FUNCTION create_order_with_stock_check(
  p_order_number TEXT,
  p_customer_id UUID DEFAULT NULL, -- references customers.id (= auth.users.id UUID)
  p_user_id UUID DEFAULT NULL, -- same as p_customer_id for authenticated users, kept separate for clarity
  p_shipping_address JSONB DEFAULT '{}'::jsonb,
  p_billing_address JSONB DEFAULT NULL,
  p_notes TEXT DEFAULT NULL,
  p_items JSONB DEFAULT '[]'::jsonb -- [{productId, quantity, variantId?}]
)
RETURNS JSONB
LANGUAGE plpgsql
AS $$
DECLARE
  v_item JSONB;
  v_product RECORD;
  v_subtotal NUMERIC := 0;
  v_shipping_fee NUMERIC := 0;
  v_free_shipping_threshold NUMERIC := 500;
  v_order_id UUID;
  v_order_items JSONB := '[]'::jsonb;
  v_out_of_stock JSONB := '[]'::jsonb;
BEGIN
  -- Get shipping settings
  SELECT value::numeric INTO v_shipping_fee
  FROM store_settings WHERE key = 'shippingFee';

  SELECT value::numeric INTO v_free_shipping_threshold
  FROM store_settings WHERE key = 'freeShippingThreshold';

  -- Validate stock for all items
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    SELECT * INTO v_product FROM products
    WHERE id = (v_item->>'productId')::uuid
    FOR UPDATE; -- Lock row to prevent race conditions

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product % not found', v_item->>'productId';
    END IF;

    IF v_product.stock < (v_item->>'quantity')::int THEN
      v_out_of_stock := v_out_of_stock || jsonb_build_object(
        'productId', v_item->>'productId',
        'name', v_product.name_en,
        'requested', (v_item->>'quantity')::int,
        'available', v_product.stock
      );
    END IF;
  END LOOP;

  -- If any items out of stock, return error
  IF jsonb_array_length(v_out_of_stock) > 0 THEN
    RETURN jsonb_build_object('error', 'out_of_stock', 'items', v_out_of_stock);
  END IF;

  -- Calculate subtotal and create order items
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    SELECT * INTO v_product FROM products WHERE id = (v_item->>'productId')::uuid;

    v_subtotal := v_subtotal + (v_product.price * (v_item->>'quantity')::int);
  END LOOP;

  -- Apply free shipping
  IF v_subtotal >= v_free_shipping_threshold THEN
    v_shipping_fee := 0;
  END IF;

  -- Create order
  INSERT INTO orders (order_number, customer_id, user_id, status, subtotal, shipping_fee, total, shipping_address, billing_address, notes)
  VALUES (
    p_order_number,
    p_customer_id,
    p_user_id,
    'pending',
    v_subtotal,
    v_shipping_fee,
    v_subtotal + v_shipping_fee,
    p_shipping_address,
    p_billing_address,
    p_notes
  )
  RETURNING id INTO v_order_id;

  -- Create order items + decrement stock
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    SELECT * INTO v_product FROM products WHERE id = (v_item->>'productId')::uuid;

    INSERT INTO order_items (order_id, product_id, product_snapshot, quantity, unit_price, total)
    VALUES (
      v_order_id,
      v_product.id,
      jsonb_build_object(
        'name_en', v_product.name_en,
        'name_zh', v_product.name_zh,
        'price', v_product.price,
        'sku', v_product.sku,
        'image', v_product.images->0
      ),
      (v_item->>'quantity')::int,
      v_product.price,
      v_product.price * (v_item->>'quantity')::int
    );

    -- Decrement stock
    UPDATE products
    SET stock = stock - (v_item->>'quantity')::int
    WHERE id = v_product.id AND stock >= (v_item->>'quantity')::int;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Insufficient stock for product %', v_product.name_en;
    END IF;
  END LOOP;

  RETURN jsonb_build_object(
    'orderId', v_order_id,
    'orderNumber', p_order_number,
    'subtotal', v_subtotal,
    'shippingFee', v_shipping_fee,
    'total', v_subtotal + v_shipping_fee
  );
END;
$$;
