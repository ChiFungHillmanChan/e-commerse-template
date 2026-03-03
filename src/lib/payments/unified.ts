export interface PaymentResult {
  paymentId: string
  method: string
  status: 'redirect' | 'qr_code' | 'pending'
  redirectUrl?: string
  qrCodeDataUrl?: string
  deepLink?: string
  expiresAt?: Date
}

export interface CreatePaymentParams {
  orderId: string
  amount: number
  currency: string
  orderNumber: string
  customerEmail?: string
  locale?: string
}

export interface PaymentProvider {
  createPayment(params: CreatePaymentParams): Promise<PaymentResult>
  handleWebhook?(request: Request): Promise<{ orderId: string; status: string }>
}
