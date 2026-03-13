import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { orderSchema } from '@/lib/validators'
import { getRateLimitResponse } from '@/lib/rate-limit'
import { sendEmail } from '@/lib/email/send'
import { OrderConfirmationEmail } from '@/lib/email/templates/order-confirmation'

export async function POST(request: Request) {
  // Rate limit
  const rateLimited = getRateLimitResponse(request, 'orders')
  if (rateLimited) return rateLimited

  const body = await request.json()

  // Validate with shared schema
  const parsed = orderSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.issues },
      { status: 400 }
    )
  }

  const { customerInfo, shippingAddress, items, paymentMethod, notes } = parsed.data
  const supabase = await createClient()

  // Get authenticated user (optional — guest checkout allowed)
  const { data: { user } } = await supabase.auth.getUser()

  // Upsert customer record if authenticated (id = auth user UUID)
  if (user) {
    const { error: customerError } = await supabase.from('customers').upsert({
      id: user.id,
      email: customerInfo.email,
      first_name: customerInfo.firstName,
      last_name: customerInfo.lastName,
      phone: customerInfo.phone || null,
    })

    if (customerError) {
      return NextResponse.json({ error: 'Failed to save customer' }, { status: 500 })
    }
  }

  // Generate order number
  const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`

  // Atomic order creation with stock validation
  const { data: result, error: rpcError } = await supabase.rpc('create_order_with_stock_check', {
    p_order_number: orderNumber,
    p_customer_id: user?.id || null,
    p_user_id: user?.id || null,
    p_shipping_address: shippingAddress,
    p_billing_address: null,
    p_notes: notes || null,
    p_items: items,
  })

  if (rpcError) {
    console.error('Order creation RPC error:', rpcError)
    return NextResponse.json({ error: 'Failed to create order' }, { status: 500 })
  }

  // Check if RPC returned an error (out of stock)
  if (result.error === 'out_of_stock') {
    return NextResponse.json(
      { error: 'Some items are out of stock', outOfStockItems: result.items },
      { status: 400 }
    )
  }

  // Fire-and-forget email — don't delay order response
  sendEmail({
    to: customerInfo.email,
    subject: `Order Confirmed: ${orderNumber}`,
    template: OrderConfirmationEmail({
      orderNumber: result.orderNumber,
      items: items.map(i => ({ name: i.productId, quantity: i.quantity, price: 0 })),
      subtotal: result.subtotal,
      shippingFee: result.shippingFee,
      total: result.total,
      shippingAddress,
    }),
  })

  return NextResponse.json({
    orderId: result.orderId,
    orderNumber: result.orderNumber,
    total: result.total,
  })
}
