import QRCode from 'qrcode'
import fpsHk from 'fps-hk'
import { createAdminClient } from '@/lib/supabase/admin'
import { QR_EXPIRY } from '@/lib/constants'
import type { PaymentProvider, CreatePaymentParams, PaymentResult } from './unified'

/**
 * FPS (Faster Payment System) provider.
 *
 * Required environment variables:
 *   FPS_ID - Your registered FPS ID (phone number, email, or FPS identifier)
 *   FPS_MERCHANT_NAME - Display name for the merchant (optional)
 *
 * FPS is a push-payment system -- the customer scans the QR code and
 * initiates payment from their banking app. There is no webhook from FPS,
 * so payments are created with status 'pending' and must be confirmed
 * manually (e.g. by the merchant in an admin panel).
 */

function generateFpsQrContent(
  fpsId: string,
  amount: number,
  merchantName: string,
  orderNumber: string
): string {
  fpsHk.reset()
  fpsHk.setMerchantID(fpsId)
  fpsHk.setTransactionAmount(amount.toFixed(2))
  fpsHk.setTransactionCurrency('344') // HKD
  fpsHk.setStoreLabel(merchantName)
  fpsHk.setReferenceLabel(orderNumber)
  return fpsHk.generate()
}

export const fpsProvider: PaymentProvider = {
  async createPayment(params: CreatePaymentParams): Promise<PaymentResult> {
    const { orderId, amount, currency, orderNumber } = params

    const fpsId = process.env.FPS_ID!
    const merchantName = process.env.FPS_MERCHANT_NAME || 'My Store'

    const qrContent = generateFpsQrContent(fpsId, amount, merchantName, orderNumber)

    const qrCodeDataUrl = await QRCode.toDataURL(qrContent, {
      width: 300,
      margin: 2,
      errorCorrectionLevel: 'M',
    })

    const deepLink = `fps://pay?fps_id=${encodeURIComponent(fpsId)}&amount=${amount}&ref=${encodeURIComponent(orderNumber)}`

    const expiresAt = new Date(Date.now() + QR_EXPIRY.FPS)

    const supabase = createAdminClient()

    const { data: payment, error } = await supabase
      .from('payments')
      .insert({
        order_id: orderId,
        method: 'fps' as const,
        status: 'pending' as const,
        amount,
        currency: currency.toUpperCase(),
        provider_transaction_id: null,
        qr_code_url: qrCodeDataUrl,
        provider_metadata: {
          fps_id: fpsId,
          qr_content: qrContent,
          order_reference: orderNumber,
          deep_link: deepLink,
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
      method: 'fps',
      status: 'pending',
      qrCodeDataUrl,
      deepLink,
      expiresAt,
    }
  },
  // No webhook for FPS -- payments are confirmed manually by the merchant.
}
