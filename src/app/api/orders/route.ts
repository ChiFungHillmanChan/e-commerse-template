import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import type { Database } from '@/lib/supabase/types'

type PaymentMethod = Database['public']['Enums']['payment_method']

interface CartItem {
  productId: string
  quantity: number
  unitPrice: number
  productSnapshot: {
    name_en: string
    name_zh: string
    image?: string
    sku?: string
  }
}

interface CreateOrderBody {
  items: CartItem[]
  customerInfo: {
    email: string
    firstName: string
    lastName: string
    phone?: string
  }
  shippingAddress: {
    line1: string
    line2?: string
    city: string
    state?: string
    postalCode: string
    country: string
  }
  billingAddress?: {
    line1: string
    line2?: string
    city: string
    state?: string
    postalCode: string
    country: string
  }
  paymentMethod: PaymentMethod
  shippingFee?: number
  notes?: string
}

function generateOrderNumber(): string {
  const now = new Date()
  const datePart = now.toISOString().slice(2, 10).replace(/-/g, '')
  const randomPart = Math.random().toString(36).substring(2, 8).toUpperCase()
  return `ORD-${datePart}-${randomPart}`
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CreateOrderBody

    if (!body.items || body.items.length === 0) {
      return NextResponse.json(
        { error: 'At least one item is required' },
        { status: 400 }
      )
    }

    if (!body.customerInfo?.email) {
      return NextResponse.json(
        { error: 'Customer email is required' },
        { status: 400 }
      )
    }

    if (!body.shippingAddress?.line1 || !body.shippingAddress?.city || !body.shippingAddress?.country) {
      return NextResponse.json(
        { error: 'Shipping address (line1, city, country) is required' },
        { status: 400 }
      )
    }

    if (!body.paymentMethod) {
      return NextResponse.json(
        { error: 'Payment method is required' },
        { status: 400 }
      )
    }

    const supabase = createAdminClient()

    // Upsert customer record
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .upsert(
        {
          id: body.customerInfo.email,
          email: body.customerInfo.email,
          first_name: body.customerInfo.firstName,
          last_name: body.customerInfo.lastName,
          phone: body.customerInfo.phone || null,
          address: body.shippingAddress,
        },
        { onConflict: 'id' }
      )
      .select('id')
      .single()

    if (customerError) {
      console.error('Customer upsert error:', customerError)
      // Continue without linking customer - not a fatal error
    }

    // Calculate totals
    const subtotal = body.items.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0
    )
    const shippingFee = body.shippingFee ?? 0
    const total = subtotal + shippingFee

    const orderNumber = generateOrderNumber()

    // Insert order
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        order_number: orderNumber,
        customer_id: customer?.id || null,
        status: 'pending' as const,
        subtotal,
        shipping_fee: shippingFee,
        total,
        shipping_address: body.shippingAddress,
        billing_address: body.billingAddress || null,
        notes: body.notes || null,
      })
      .select('id, order_number')
      .single()

    if (orderError || !order) {
      console.error('Order insert error:', orderError)
      return NextResponse.json(
        { error: 'Failed to create order' },
        { status: 500 }
      )
    }

    // Insert order items
    const orderItems = body.items.map((item) => ({
      order_id: order.id,
      product_id: item.productId,
      product_snapshot: item.productSnapshot,
      quantity: item.quantity,
      unit_price: item.unitPrice,
      total: item.unitPrice * item.quantity,
    }))

    const { error: itemsError } = await supabase
      .from('order_items')
      .insert(orderItems)

    if (itemsError) {
      console.error('Order items insert error:', itemsError)
      // Clean up the order if items fail
      await supabase.from('orders').delete().eq('id', order.id)
      return NextResponse.json(
        { error: 'Failed to create order items' },
        { status: 500 }
      )
    }

    return NextResponse.json(
      {
        orderId: order.id,
        orderNumber: order.order_number,
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Order creation error:', error)
    return NextResponse.json(
      { error: 'Failed to create order' },
      { status: 500 }
    )
  }
}
