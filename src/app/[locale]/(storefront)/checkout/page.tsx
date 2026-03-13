'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useTranslations, useLocale } from 'next-intl'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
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
import { Loader2, ShoppingCart, AlertCircle } from 'lucide-react'
import { orderSchema, type OrderInput } from '@/lib/validators'
import type { PAYMENT_METHODS } from '@/lib/constants'

type PaymentMethod = (typeof PAYMENT_METHODS)[keyof typeof PAYMENT_METHODS]

interface QrPaymentData {
  paymentId: string
  qrCodeDataUrl: string
  method: 'alipay_hk' | 'payme' | 'fps'
  expiresAt: Date
  deepLink?: string
}

interface OutOfStockItem {
  productId: string
  name: string
  requested: number
  available: number
}

export default function CheckoutPage() {
  const t = useTranslations('storefront.checkout')
  const tCart = useTranslations('storefront.cart')
  const tCommon = useTranslations('common')
  const locale = useLocale()
  const router = useRouter()
  const { items, subtotal, clearCart } = useCart()

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [qrPayment, setQrPayment] = useState<QrPaymentData | null>(null)
  const [outOfStockItems, setOutOfStockItems] = useState<OutOfStockItem[]>([])

  const total = subtotal()
  const shippingFee = total >= 500 ? 0 : 50
  const grandTotal = total + shippingFee

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<OrderInput>({
    resolver: zodResolver(orderSchema),
    defaultValues: {
      customerInfo: { email: '', firstName: '', lastName: '', phone: '' },
      shippingAddress: { line1: '', line2: '', city: '', state: '', postalCode: '', country: 'HK' },
      items: items.map(item => ({
        productId: item.id,
        quantity: item.quantity,
        variantId: item.variant,
      })),
      paymentMethod: 'stripe',
      notes: '',
    },
  })

  const paymentMethod = watch('paymentMethod')

  const onSubmit = async (data: OrderInput) => {
    if (items.length === 0) return
    setIsSubmitting(true)
    setOutOfStockItems([])

    try {
      // Always use fresh cart items
      data.items = items.map(item => ({
        productId: item.id,
        quantity: item.quantity,
        variantId: item.variant,
      }))

      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      const result = await response.json()

      if (!response.ok) {
        if (result.outOfStockItems) {
          setOutOfStockItems(result.outOfStockItems)
        }
        throw new Error(result.error || 'Failed to create order')
      }

      if (paymentMethod === 'stripe' && result.checkoutUrl) {
        clearCart()
        window.location.href = result.checkoutUrl
        return
      }

      if (['alipay_hk', 'payme', 'fps'].includes(paymentMethod) && result.payment) {
        setQrPayment({
          paymentId: result.payment.id,
          qrCodeDataUrl: result.payment.qrCodeUrl,
          method: paymentMethod as 'alipay_hk' | 'payme' | 'fps',
          expiresAt: new Date(result.payment.expiresAt),
          deepLink: result.payment.deepLink,
        })
        return
      }

      clearCart()
      router.push(`/order/confirmation?order_id=${result.orderId}`)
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

      {outOfStockItems.length > 0 && (
        <div className="mb-6 rounded-lg border border-destructive/50 bg-destructive/10 p-4">
          <div className="flex items-center gap-2 mb-2">
            <AlertCircle className="h-5 w-5 text-destructive" />
            <p className="font-semibold text-destructive">Some items are out of stock</p>
          </div>
          <ul className="space-y-1 text-sm">
            {outOfStockItems.map(item => (
              <li key={item.productId}>
                {item.name}: requested {item.requested}, only {item.available} available
              </li>
            ))}
          </ul>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)}>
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
                    {...register('customerInfo.email')}
                    placeholder="you@example.com"
                  />
                  {errors.customerInfo?.email && (
                    <p className="text-sm text-destructive">{errors.customerInfo.email.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">{t('phone')}</Label>
                  <Input
                    id="phone"
                    type="tel"
                    {...register('customerInfo.phone')}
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
                    {...register('customerInfo.firstName')}
                  />
                  {errors.customerInfo?.firstName && (
                    <p className="text-sm text-destructive">{errors.customerInfo.firstName.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">{t('lastName')}</Label>
                  <Input
                    id="lastName"
                    {...register('customerInfo.lastName')}
                  />
                  {errors.customerInfo?.lastName && (
                    <p className="text-sm text-destructive">{errors.customerInfo.lastName.message}</p>
                  )}
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="line1">{t('address')}</Label>
                  <Input
                    id="line1"
                    {...register('shippingAddress.line1')}
                  />
                  {errors.shippingAddress?.line1 && (
                    <p className="text-sm text-destructive">{errors.shippingAddress.line1.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="line2">Address Line 2</Label>
                  <Input
                    id="line2"
                    {...register('shippingAddress.line2')}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="city">{t('city')}</Label>
                  <Input
                    id="city"
                    {...register('shippingAddress.city')}
                    placeholder="Hong Kong"
                  />
                  {errors.shippingAddress?.city && (
                    <p className="text-sm text-destructive">{errors.shippingAddress.city.message}</p>
                  )}
                </div>
              </div>
            </section>

            {/* Payment Method */}
            <section>
              <h2 className="mb-4 text-lg font-semibold">{t('paymentMethod')}</h2>
              <PaymentSelector
                value={paymentMethod}
                onChange={(method) => setValue('paymentMethod', method as OrderInput['paymentMethod'])}
                enabledMethods={['stripe', 'alipay_hk', 'payme', 'fps']}
              />
            </section>

            {/* Order Notes */}
            <section>
              <h2 className="mb-4 text-lg font-semibold">{t('orderNotes')}</h2>
              <Textarea
                {...register('notes')}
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
