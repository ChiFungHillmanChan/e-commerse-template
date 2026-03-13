import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { alipayHkProvider } from '@/lib/payments/alipay-hk'
import { DEFAULT_CURRENCY } from '@/lib/constants'
import { getRateLimitResponse } from '@/lib/rate-limit'

export async function POST(request: Request) {
  const rateLimited = getRateLimitResponse(request, 'payments')
  if (rateLimited) return rateLimited

  try {
    const body = await request.json()
    const { orderId } = body as { orderId?: string }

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

    const result = await alipayHkProvider.createPayment({
      orderId: order.id,
      amount: order.total,
      currency: DEFAULT_CURRENCY,
      orderNumber: order.order_number,
    })

    return NextResponse.json({
      paymentId: result.paymentId,
      qrCodeDataUrl: result.qrCodeDataUrl,
      deepLink: result.deepLink,
      expiresAt: result.expiresAt?.toISOString(),
    })
  } catch (error) {
    console.error('AlipayHK order creation error:', error)
    return NextResponse.json(
      { error: 'Failed to create AlipayHK payment' },
      { status: 500 }
    )
  }
}
