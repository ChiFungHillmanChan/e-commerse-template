'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useTranslations, useLocale } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import { PaymentSelector } from '@/components/storefront/payment-selector'
import { QrCodeDisplay } from '@/components/storefront/qr-code-display'
import { useCart } from '@/hooks/use-cart'
import { Link, useRouter } from '@/i18n/navigation'
import { formatPrice } from '@/lib/utils'
import { Loader2, ShoppingCart } from 'lucide-react'
import type { PAYMENT_METHODS } from '@/lib/constants'

type PaymentMethod = (typeof PAYMENT_METHODS)[keyof typeof PAYMENT_METHODS]

interface QrPaymentData {
  paymentId: string
  qrCodeDataUrl: string
  method: 'alipay_hk' | 'payme' | 'fps'
  expiresAt: Date
  deepLink?: string
}

export default function CheckoutPage() {
  const t = useTranslations('storefront.checkout')
  const tCart = useTranslations('storefront.cart')
  const tCommon = useTranslations('common')
  const locale = useLocale()
  const router = useRouter()
  const { items, subtotal, clearCart } = useCart()

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('stripe')
  const [qrPayment, setQrPayment] = useState<QrPaymentData | null>(null)

  const [form, setForm] = useState({
    email: '',
    phone: '',
    firstName: '',
    lastName: '',
    address: '',
    city: '',
    district: '',
    notes: '',
  })

  const total = subtotal()
  const shippingFee = total >= 500 ? 0 : 50
  const grandTotal = total + shippingFee

  const updateField = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (items.length === 0) return

    setIsSubmitting(true)

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: items.map((item) => ({
            productId: item.id,
            quantity: item.quantity,
            variant: item.variant,
          })),
          customer: {
            email: form.email,
            phone: form.phone,
            firstName: form.firstName,
            lastName: form.lastName,
          },
          shippingAddress: {
            address: form.address,
            city: form.city,
            district: form.district,
          },
          notes: form.notes,
          paymentMethod,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create order')
      }

      if (paymentMethod === 'stripe' && data.checkoutUrl) {
        clearCart()
        window.location.href = data.checkoutUrl
        return
      }

      if (['alipay_hk', 'payme', 'fps'].includes(paymentMethod) && data.payment) {
        setQrPayment({
          paymentId: data.payment.id,
          qrCodeDataUrl: data.payment.qrCodeUrl,
          method: paymentMethod as 'alipay_hk' | 'payme' | 'fps',
          expiresAt: new Date(data.payment.expiresAt),
          deepLink: data.payment.deepLink,
        })
        return
      }

      clearCart()
      router.push(`/order/confirmation?order_id=${data.orderId}`)
    } catch (error) {
      console.error('Checkout error:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handlePaymentSuccess = () => {
    clearCart()
    router.push(`/order/confirmation?order_id=${qrPayment?.paymentId}`)
  }

  if (items.length === 0 && !qrPayment) {
    return (
      <div className="container mx-auto flex flex-col items-center justify-center px-4 py-20 text-center">
        <ShoppingCart className="mb-4 h-16 w-16 text-muted-foreground" />
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <p className="mt-2 text-muted-foreground">{tCommon('empty.cart')}</p>
        <Link href="/products" className="mt-6">
          <Button>{tCommon('actions.continueShopping')}</Button>
        </Link>
      </div>
    )
  }

  if (qrPayment) {
    return (
      <div className="container mx-auto max-w-lg px-4 py-12">
        <h1 className="mb-6 text-center text-2xl font-bold">{t('title')}</h1>
        <QrCodeDisplay
          paymentId={qrPayment.paymentId}
          qrCodeDataUrl={qrPayment.qrCodeDataUrl}
          method={qrPayment.method}
          expiresAt={qrPayment.expiresAt}
          deepLink={qrPayment.deepLink}
          onSuccess={handlePaymentSuccess}
          onExpired={() => setQrPayment(null)}
          onRegenerate={() => setQrPayment(null)}
        />
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="mb-8 text-3xl font-bold">{t('title')}</h1>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-3">
          {/* Form */}
          <div className="space-y-8 lg:col-span-2">
            {/* Contact Info */}
            <section>
              <h2 className="mb-4 text-lg font-semibold">{t('contactInfo')}</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="email">{t('email')}</Label>
                  <Input
                    id="email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    placeholder="you@example.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">{t('phone')}</Label>
                  <Input
                    id="phone"
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    placeholder="+852 9XXX XXXX"
                  />
                </div>
              </div>
            </section>

            {/* Shipping Address */}
            <section>
              <h2 className="mb-4 text-lg font-semibold">{t('shippingAddress')}</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="firstName">{t('firstName')}</Label>
                  <Input
                    id="firstName"
                    required
                    value={form.firstName}
                    onChange={(e) => updateField('firstName', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">{t('lastName')}</Label>
                  <Input
                    id="lastName"
                    required
                    value={form.lastName}
                    onChange={(e) => updateField('lastName', e.target.value)}
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="address">{t('address')}</Label>
                  <Input
                    id="address"
                    required
                    value={form.address}
                    onChange={(e) => updateField('address', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="district">{t('district')}</Label>
                  <Input
                    id="district"
                    required
                    value={form.district}
                    onChange={(e) => updateField('district', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="city">{t('city')}</Label>
                  <Input
                    id="city"
                    required
                    value={form.city}
                    onChange={(e) => updateField('city', e.target.value)}
                    placeholder="Hong Kong"
                  />
                </div>
              </div>
            </section>

            {/* Payment Method */}
            <section>
              <h2 className="mb-4 text-lg font-semibold">{t('paymentMethod')}</h2>
              <PaymentSelector
                value={paymentMethod}
                onChange={setPaymentMethod}
                enabledMethods={['stripe', 'alipay_hk', 'payme', 'fps']}
              />
            </section>

            {/* Order Notes */}
            <section>
              <h2 className="mb-4 text-lg font-semibold">{t('orderNotes')}</h2>
              <Textarea
                value={form.notes}
                onChange={(e) => updateField('notes', e.target.value)}
                rows={3}
                placeholder={t('orderNotes')}
              />
            </section>
          </div>

          {/* Order Summary */}
          <div>
            <div className="sticky top-24 rounded-lg border bg-card p-6">
              <h2 className="text-lg font-semibold">{tCart('title')}</h2>
              <Separator className="my-4" />

              <div className="max-h-64 space-y-3 overflow-y-auto">
                {items.map((item) => {
                  const key = item.variant
                    ? `${item.id}-${item.variant}`
                    : item.id
                  const name = locale === 'zh' ? item.nameZh : item.name
                  return (
                    <div key={key} className="flex gap-3">
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-md bg-muted">
                        <Image
                          src={item.image || '/placeholder.svg'}
                          alt={name}
                          fill
                          className="object-cover"
                          sizes="56px"
                        />
                      </div>
                      <div className="flex-1">
                        <p className="line-clamp-1 text-sm font-medium">{name}</p>
                        <p className="text-xs text-muted-foreground">
                          x{item.quantity}
                        </p>
                      </div>
                      <span className="text-sm font-medium">
                        {formatPrice(item.price * item.quantity)}
                      </span>
                    </div>
                  )
                })}
              </div>

              <Separator className="my-4" />

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{tCart('subtotal')}</span>
                  <span>{formatPrice(total)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{tCart('shipping')}</span>
                  <span>
                    {shippingFee === 0 ? tCart('freeShipping') : formatPrice(shippingFee)}
                  </span>
                </div>
                <Separator />
                <div className="flex justify-between font-semibold">
                  <span>{tCart('total')}</span>
                  <span className="text-lg">{formatPrice(grandTotal)}</span>
                </div>
              </div>

              <Button
                type="submit"
                className="mt-6 w-full"
                size="lg"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t('processing')}
                  </>
                ) : (
                  t('placeOrder')
                )}
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  )
}
