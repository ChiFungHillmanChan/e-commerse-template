import { NextResponse } from 'next/server'
import { stripeProvider } from '@/lib/payments/stripe'

export async function POST(request: Request) {
  try {
    const result = await stripeProvider.handleWebhook!(request)

    return NextResponse.json({
      received: true,
      orderId: result.orderId,
      status: result.status,
    })
  } catch (error) {
    console.error('Stripe webhook error:', error)

    const message = error instanceof Error ? error.message : 'Webhook processing failed'

    if (message.includes('signature') || message.includes('Unhandled event')) {
      return NextResponse.json({ error: message }, { status: 400 })
    }

    return NextResponse.json(
      { error: 'Webhook processing failed' },
      { status: 500 }
    )
  }
}
