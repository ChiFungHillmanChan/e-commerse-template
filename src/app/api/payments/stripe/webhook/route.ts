import { NextResponse } from 'next/server'
import { stripeProvider } from '@/lib/payments/stripe'
import { sendEmail } from '@/lib/email/send'
import { PaymentConfirmedEmail } from '@/lib/email/templates/payment-confirmed'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request: Request) {
  try {
    const result = await stripeProvider.handleWebhook!(request)

    // Send payment confirmed email
    if (result.status === 'completed' && result.orderId) {
      const supabase = createAdminClient()
      const { data: order } = await supabase
        .from('orders')
        .select('order_number, total, customer_id')
        .eq('id', result.orderId)
        .single()

      if (order?.customer_id) {
        const { data: customer } = await supabase
          .from('customers')
          .select('email')
          .eq('id', order.customer_id)
          .single()

        if (customer?.email) {
          sendEmail({
            to: customer.email,
            subject: `Payment Confirmed: ${order.order_number}`,
            template: PaymentConfirmedEmail({
              orderNumber: order.order_number,
              paymentMethod: 'stripe',
              amount: order.total,
            }),
          })
        }
      }
    }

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
