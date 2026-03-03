export const SITE_NAME = 'My Store'
export const SITE_DESCRIPTION = 'Your one-stop online shop in Hong Kong'
export const DEFAULT_CURRENCY = 'HKD'
export const DEFAULT_LOCALE = 'en'
export const SUPPORTED_LOCALES = ['en', 'zh'] as const
export type Locale = (typeof SUPPORTED_LOCALES)[number]

export const ORDER_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  PROCESSING: 'processing',
  SHIPPED: 'shipped',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
  REFUNDED: 'refunded',
} as const

export const PAYMENT_METHODS = {
  STRIPE: 'stripe',
  ALIPAY_HK: 'alipay_hk',
  PAYME: 'payme',
  FPS: 'fps',
} as const

export const PAYMENT_STATUS = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  FAILED: 'failed',
  EXPIRED: 'expired',
  REFUNDED: 'refunded',
} as const

export const QR_EXPIRY = {
  ALIPAY_HK: 30 * 60 * 1000, // 30 minutes
  PAYME: 5 * 60 * 1000, // 5 minutes
  FPS: 60 * 60 * 1000, // 1 hour (no real expiry, but UI timeout)
} as const

export const ITEMS_PER_PAGE = 12
export const ADMIN_ITEMS_PER_PAGE = 20
