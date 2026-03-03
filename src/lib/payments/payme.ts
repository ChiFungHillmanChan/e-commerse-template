import crypto from 'crypto'
import { createAdminClient } from '@/lib/supabase/admin'
import { QR_EXPIRY } from '@/lib/constants'
import type { PaymentProvider, CreatePaymentParams, PaymentResult } from './unified'

/**
 * PayMe Business provider via HSBC PayMe Business API.
 *
 * Required environment variables:
 *   PAYME_CLIENT_ID     - OAuth2 client ID from HSBC developer portal
 *   PAYME_CLIENT_SECRET - OAuth2 client secret
 *   PAYME_MERCHANT_ID   - PayMe Business merchant identifier
 *   PAYME_ENDPOINT      - (optional) defaults to production endpoint
 *   PAYME_WEBHOOK_SECRET - Webhook verification secret
 *
 * This requires an active HSBC PayMe Business account.
 * Apply at: https://payme.hsbc.com.hk/business
 */

const PAYME_ENDPOINT =
  process.env.PAYME_ENDPOINT || 'https://api.payme.hsbc.com.hk'

let cachedAccessToken: { token: string; expiresAt: number } | null = null

async function getAccessToken(): Promise<string> {
  if (cachedAccessToken && Date.now() < cachedAccessToken.expiresAt - 60_000) {
    return cachedAccessToken.token
  }

  const clientId = process.env.PAYME_CLIENT_ID!
  const clientSecret = process.env.PAYME_CLIENT_SECRET!

  const response = await fetch(`${PAYME_ENDPOINT}/oauth2/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
    },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      scope: 'payment',
    }),
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`PayMe OAuth2 token error (${response.status}): ${errorText}`)
  }

  const data = (await response.json()) as {
    access_token: string
    expires_in: number
  }

  cachedAccessToken = {
    token: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  }

  return data.access_token
}

interface PayMePaymentResponse {
  paymentRequestId: string
  status: string
  qrCodeUrl: string
  webLink: string
  appLink: string
  expiresAt: string
}

async function createPayMePaymentRequest(
  orderId: string,
  amount: number,
  currency: string,
  orderNumber: string
): Promise<PayMePaymentResponse> {
  const accessToken = await getAccessToken()
  const merchantId = process.env.PAYME_MERCHANT_ID!
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'

  const response = await fetch(`${PAYME_ENDPOINT}/v1/merchants/${merchantId}/payments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      paymentRequestId: `payme_${orderId}_${Date.now()}`,
      amount: {
        value: amount.toFixed(2),
        currency: currency.toUpperCase(),
      },
      description: `Order ${orderNumber}`,
      reference: orderNumber,
      notificationUrl: `${baseUrl}/api/payments/payme/webhook`,
      redirectUrl: `${baseUrl}/order/confirmation?order_id=${orderId}`,
      expiresIn: Math.floor(QR_EXPIRY.PAYME / 1000),
    }),
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`PayMe payment creation error (${response.status}): ${errorText}`)
  }

  return response.json() as Promise<PayMePaymentResponse>
}

function verifyPayMeWebhookSignature(
  body: string,
  signatureHeader: string
): boolean {
  const secret = process.env.PAYME_WEBHOOK_SECRET
  if (!secret) return false

  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(body)
    .digest('hex')

  return crypto.timingSafeEqual(
    Buffer.from(signatureHeader),
    Buffer.from(expectedSignature)
  )
}

export const paymeProvider: PaymentProvider = {
  async createPayment(params: CreatePaymentParams): Promise<PaymentResult> {
    const { orderId, amount, currency, orderNumber } = params

    const expiresAt = new Date(Date.now() + QR_EXPIRY.PAYME)

    const paymeResponse = await createPayMePaymentRequest(
      orderId,
      amount,
      currency,
      orderNumber
    )

    const supabase = createAdminClient()

    const { data: payment, error } = await supabase
      .from('payments')
      .insert({
        order_id: orderId,
        method: 'payme' as const,
        status: 'pending' as const,
        amount,
        currency: currency.toUpperCase(),
        provider_transaction_id: paymeResponse.paymentRequestId,
        qr_code_url: paymeResponse.qrCodeUrl,
        provider_metadata: {
          payment_request_id: paymeResponse.paymentRequestId,
          web_link: paymeResponse.webLink,
          app_link: paymeResponse.appLink,
          payme_status: paymeResponse.status,
        },
        expires_at: expiresAt.toISOString(),
      })
      .select('id')
      .single()

    if (error) {
      throw new Error(`Failed to create payment record: ${error.message}`)
    }

    return {
      paymentId: payment.id,
      method: 'payme',
      status: 'qr_code',
      qrCodeDataUrl: paymeResponse.qrCodeUrl,
      deepLink: paymeResponse.appLink,
      expiresAt,
    }
  },

  async handleWebhook(request: Request): Promise<{ orderId: string; status: string }> {
    const body = await request.text()
    const signatureHeader = request.headers.get('x-payme-signature') || ''

    const isValid = verifyPayMeWebhookSignature(body, signatureHeader)
    if (!isValid) {
      throw new Error('Invalid PayMe webhook signature')
    }

    const payload = JSON.parse(body) as {
      paymentRequestId: string
      status: string
      reference: string
      transactionId?: string
    }

    const supabase = createAdminClient()

    const { data: existingPayment, error: lookupError } = await supabase
      .from('payments')
      .select('order_id')
      .eq('provider_transaction_id', payload.paymentRequestId)
      .eq('method', 'payme')
      .single()

    if (lookupError || !existingPayment) {
      throw new Error(`Payment not found for PayMe request: ${payload.paymentRequestId}`)
    }

    const orderId = existingPayment.order_id

    let newStatus: 'completed' | 'failed' | 'expired'
    if (payload.status === 'COMPLETED' || payload.status === 'SUCCESS') {
      newStatus = 'completed'
    } else if (payload.status === 'EXPIRED') {
      newStatus = 'expired'
    } else {
      newStatus = 'failed'
    }

    const { error: paymentError } = await supabase
      .from('payments')
      .update({
        status: newStatus,
        provider_metadata: {
          payment_request_id: payload.paymentRequestId,
          payme_status: payload.status,
          transaction_id: payload.transactionId,
        },
      })
      .eq('order_id', orderId)
      .eq('method', 'payme')

    if (paymentError) {
      throw new Error(`Failed to update payment: ${paymentError.message}`)
    }

    if (newStatus === 'completed') {
      const { error: orderError } = await supabase
        .from('orders')
        .update({ status: 'confirmed' as const })
        .eq('id', orderId)

      if (orderError) {
        throw new Error(`Failed to update order: ${orderError.message}`)
      }
    }

    return { orderId, status: newStatus }
  },
}
