import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { stripeProvider } from '@/lib/payments/stripe'
import { DEFAULT_CURRENCY } from '@/lib/constants'
import { getRateLimitResponse } from '@/lib/rate-limit'

export async function POST(request: Request) {
  const rateLimited = getRateLimitResponse(request, 'payments')
  if (rateLimited) return rateLimited

  try {
    const body = await request.json()
    const { orderId, locale } = body as { orderId?: string; locale?: string }

    if (!orderId) {
      return NextResponse.json(
        { error: 'orderId is required' },
        { status: 400 }
      )
    }

    const supabase = createAdminClient()

    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single()

    if (orderError || !order) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      )
    }

    if (order.status !== 'pending') {
      return NextResponse.json(
        { error: 'Order is not in pending status' },
        { status: 400 }
      )
    }

    let customerEmail: string | undefined
    if (order.customer_id) {
      const { data: customer } = await supabase
        .from('customers')
        .select('email')
        .eq('id', order.customer_id)
        .single()

      customerEmail = customer?.email
    }

    const result = await stripeProvider.createPayment({
      orderId: order.id,
      amount: order.total,
      currency: DEFAULT_CURRENCY,
      orderNumber: order.order_number,
      customerEmail,
      locale,
    })

    return NextResponse.json({ url: result.redirectUrl })
  } catch (error) {
    console.error('Stripe session creation error:', error)
    return NextResponse.json(
      { error: 'Failed to create payment session' },
      { status: 500 }
    )
  }
}
