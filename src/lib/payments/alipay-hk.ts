import crypto from 'crypto'
import QRCode from 'qrcode'
import { createAdminClient } from '@/lib/supabase/admin'
import { QR_EXPIRY } from '@/lib/constants'
import type { PaymentProvider, CreatePaymentParams, PaymentResult } from './unified'

/**
 * AlipayHK provider via Antom (Alipay+ global) HTTP API.
 *
 * Required environment variables:
 *   ANTOM_CLIENT_ID          - Merchant client ID from Antom dashboard
 *   ANTOM_MERCHANT_PRIVATE_KEY - RSA private key (PEM) for request signing
 *   ANTOM_ALIPAY_PUBLIC_KEY  - Alipay public key (PEM) for response/webhook verification
 *   ANTOM_ENDPOINT           - (optional) defaults to production endpoint
 *
 * This requires an active Antom merchant account. Sign up at:
 * https://global.alipay.com/
 */

const ANTOM_ENDPOINT =
  process.env.ANTOM_ENDPOINT || 'https://open-sea-global.alipay.com'

function generateRequestId(): string {
  return `req_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`
}

function signRequest(
  httpMethod: string,
  path: string,
  clientId: string,
  requestTime: string,
  body: string
): string {
  const privateKey = process.env.ANTOM_MERCHANT_PRIVATE_KEY!
  const content = `${httpMethod} ${path}\n${clientId}.${requestTime}.${body}`
  const sign = crypto.createSign('RSA-SHA256')
  sign.update(content)
  sign.end()
  return sign.sign(privateKey, 'base64')
}

function verifyWebhookSignature(
  httpMethod: string,
  path: string,
  clientId: string,
  responseTime: string,
  body: string,
  signature: string
): boolean {
  const publicKey = process.env.ANTOM_ALIPAY_PUBLIC_KEY
  if (!publicKey) return false

  const content = `${httpMethod} ${path}\n${clientId}.${responseTime}.${body}`
  const verify = crypto.createVerify('RSA-SHA256')
  verify.update(content)
  verify.end()
  return verify.verify(publicKey, signature, 'base64')
}

interface AntomPayResponse {
  result: {
    resultCode: string
    resultStatus: string
    resultMessage: string
  }
  paymentId?: string
  codeValueText?: string
  codeUrl?: string
  normalUrl?: string
  appLink?: string
}

async function callAntomApi(
  path: string,
  body: Record<string, unknown>
): Promise<AntomPayResponse> {
  const clientId = process.env.ANTOM_CLIENT_ID!
  const requestTime = new Date().toISOString()
  const bodyStr = JSON.stringify(body)

  const signature = signRequest('POST', path, clientId, requestTime, bodyStr)

  const response = await fetch(`${ANTOM_ENDPOINT}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Client-Id': clientId,
      'Request-Time': requestTime,
      Signature: `algorithm=RSA256,keyVersion=1,signature=${signature}`,
    },
    body: bodyStr,
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`Antom API error (${response.status}): ${errorText}`)
  }

  return response.json() as Promise<AntomPayResponse>
}

export const alipayHkProvider: PaymentProvider = {
  async createPayment(params: CreatePaymentParams): Promise<PaymentResult> {
    const { orderId, amount, currency, orderNumber } = params

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'
    const expiresAt = new Date(Date.now() + QR_EXPIRY.ALIPAY_HK)

    const requestBody = {
      productCode: 'IN_STORE_PAYMENT',
      paymentRequestId: `pay_${orderId}_${Date.now()}`,
      order: {
        referenceOrderId: orderId,
        orderDescription: `Order ${orderNumber}`,
        orderAmount: {
          value: Math.round(amount * 100).toString(),
          currency: currency.toUpperCase(),
        },
        merchant: {
          referenceMerchantId: process.env.ANTOM_CLIENT_ID!,
          merchantMCC: '5411',
          merchantName: process.env.NEXT_PUBLIC_SITE_NAME || 'My Store',
        },
      },
      paymentAmount: {
        value: Math.round(amount * 100).toString(),
        currency: currency.toUpperCase(),
      },
      paymentMethod: {
        paymentMethodType: 'ALIPAY_HK',
      },
      paymentNotifyUrl: `${baseUrl}/api/payments/alipay-hk/webhook`,
      paymentExpiryTime: expiresAt.toISOString(),
    }

    const response = await callAntomApi(
      '/ams/api/v1/payments/pay',
      requestBody
    )

    if (response.result.resultStatus !== 'S' && response.result.resultStatus !== 'U') {
      throw new Error(
        `AlipayHK payment creation failed: ${response.result.resultMessage}`
      )
    }

    const qrContent = response.codeValueText || response.codeUrl || response.normalUrl
    if (!qrContent) {
      throw new Error('No QR code content returned from AlipayHK')
    }

    const qrCodeDataUrl = await QRCode.toDataURL(qrContent, {
      width: 300,
      margin: 2,
      errorCorrectionLevel: 'M',
    })

    const deepLink = response.appLink || `alipays://platformapi/startapp?appId=2021003115600195&page=pages/index/index&query=${encodeURIComponent(`amt=${amount}&ref=${orderNumber}`)}`

    const supabase = createAdminClient()

    const { data: payment, error } = await supabase
      .from('payments')
      .insert({
        order_id: orderId,
        method: 'alipay_hk' as const,
        status: 'pending' as const,
        amount,
        currency: currency.toUpperCase(),
        provider_transaction_id: response.paymentId || null,
        qr_code_url: qrCodeDataUrl,
        provider_metadata: {
          payment_request_id: requestBody.paymentRequestId,
          antom_payment_id: response.paymentId,
          code_value: qrContent,
          app_link: deepLink,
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
      method: 'alipay_hk',
      status: 'qr_code',
      qrCodeDataUrl,
      deepLink,
      expiresAt,
    }
  },

  async handleWebhook(request: Request): Promise<{ orderId: string; status: string }> {
    const body = await request.text()
    const clientId = request.headers.get('client-id') || ''
    const responseTime = request.headers.get('response-time') || ''
    const signatureHeader = request.headers.get('signature') || ''

    const signatureMatch = signatureHeader.match(/signature=(.+)/)
    const signature = signatureMatch ? signatureMatch[1] : ''

    const isValid = verifyWebhookSignature(
      'POST',
      '/api/payments/alipay-hk/webhook',
      clientId,
      responseTime,
      body,
      signature
    )

    if (!isValid) {
      throw new Error('Invalid Antom webhook signature')
    }

    const payload = JSON.parse(body)
    const orderId = payload.order?.referenceOrderId
    const paymentStatus = payload.result?.resultStatus

    if (!orderId) {
      throw new Error('Missing referenceOrderId in webhook payload')
    }

    const supabase = createAdminClient()
    let newStatus: 'completed' | 'failed'

    if (paymentStatus === 'S') {
      newStatus = 'completed'
    } else {
      newStatus = 'failed'
    }

    const { error: paymentError } = await supabase
      .from('payments')
      .update({
        status: newStatus,
        provider_transaction_id: payload.paymentId || null,
        provider_metadata: payload,
      })
      .eq('order_id', orderId)
      .eq('method', 'alipay_hk')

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
