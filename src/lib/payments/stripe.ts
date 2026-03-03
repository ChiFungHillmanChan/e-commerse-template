import Stripe from 'stripe'
import { createAdminClient } from '@/lib/supabase/admin'
import type { PaymentProvider, CreatePaymentParams, PaymentResult } from './unified'

function getStripe() {
  return new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: '2026-02-25.clover',
  })
}

export const stripeProvider: PaymentProvider = {
  async createPayment(params: CreatePaymentParams): Promise<PaymentResult> {
    const { orderId, amount, currency, orderNumber, customerEmail, locale } = params

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'

    const session = await getStripe().checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: currency.toLowerCase(),
            product_data: {
              name: `Order ${orderNumber}`,
            },
            unit_amount: Math.round(amount * 100),
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${baseUrl}/order/confirmation?order_id=${orderId}`,
      cancel_url: `${baseUrl}/checkout`,
      customer_email: customerEmail || undefined,
      locale: (locale === 'zh' ? 'zh-HK' : 'en') as Stripe.Checkout.SessionCreateParams.Locale,
      metadata: {
        order_id: orderId,
        order_number: orderNumber,
      },
    })

    const supabase = createAdminClient()

    const { data: payment, error } = await supabase
      .from('payments')
      .insert({
        order_id: orderId,
        method: 'stripe' as const,
        status: 'pending' as const,
        amount,
        currency: currency.toUpperCase(),
        provider_transaction_id: session.id,
        provider_metadata: {
          checkout_session_id: session.id,
          payment_intent: session.payment_intent,
        },
      })
      .select('id')
      .single()

    if (error) {
      throw new Error(`Failed to create payment record: ${error.message}`)
    }

    return {
      paymentId: payment.id,
      method: 'stripe',
      status: 'redirect',
      redirectUrl: session.url!,
    }
  },

  async handleWebhook(request: Request): Promise<{ orderId: string; status: string }> {
    const body = await request.text()
    const signature = request.headers.get('stripe-signature')

    if (!signature) {
      throw new Error('Missing Stripe webhook signature')
    }

    const event = getStripe().webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    )

    if (event.type !== 'checkout.session.completed') {
      throw new Error(`Unhandled event type: ${event.type}`)
    }

    const session = event.data.object as Stripe.Checkout.Session
    const orderId = session.metadata?.order_id

    if (!orderId) {
      throw new Error('Missing order_id in session metadata')
    }

    const supabase = createAdminClient()

    const { error: paymentError } = await supabase
      .from('payments')
      .update({
        status: 'completed' as const,
        provider_transaction_id: (session.payment_intent as string) || session.id,
        provider_metadata: {
          checkout_session_id: session.id,
          payment_intent: session.payment_intent,
          payment_status: session.payment_status,
          amount_total: session.amount_total,
          currency: session.currency,
        },
      })
      .eq('order_id', orderId)
      .eq('method', 'stripe')

    if (paymentError) {
      throw new Error(`Failed to update payment: ${paymentError.message}`)
    }

    const { error: orderError } = await supabase
      .from('orders')
      .update({ status: 'confirmed' as const })
      .eq('id', orderId)

    if (orderError) {
      throw new Error(`Failed to update order: ${orderError.message}`)
    }

    return { orderId, status: 'completed' }
  },
}

export { getStripe }
