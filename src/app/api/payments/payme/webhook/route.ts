import { NextResponse } from 'next/server'
import { paymeProvider } from '@/lib/payments/payme'

export async function POST(request: Request) {
  try {
    const result = await paymeProvider.handleWebhook!(request)

    return NextResponse.json({
      success: true,
      orderId: result.orderId,
      status: result.status,
    })
  } catch (error) {
    console.error('PayMe webhook error:', error)

    const message = error instanceof Error ? error.message : 'Webhook processing failed'

    if (message.includes('signature')) {
      return NextResponse.json({ error: message }, { status: 401 })
    }

    if (message.includes('not found')) {
      return NextResponse.json({ error: message }, { status: 404 })
    }

    return NextResponse.json(
      { error: 'Webhook processing failed' },
      { status: 500 }
    )
  }
}
