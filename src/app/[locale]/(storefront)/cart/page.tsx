'use client'

import Image from 'next/image'
import { useTranslations, useLocale } from 'next-intl'
import { Minus, Plus, Trash2, ShoppingCart, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { useCart } from '@/hooks/use-cart'
import { Link } from '@/i18n/navigation'
import { formatPrice } from '@/lib/utils'

export default function CartPage() {
  const t = useTranslations('storefront.cart')
  const tCommon = useTranslations('common')
  const locale = useLocale()
  const { items, removeItem, updateQuantity, itemCount, subtotal, clearCart } = useCart()
  const count = itemCount()
  const total = subtotal()
  const shippingFee = total >= 500 ? 0 : 50

  if (items.length === 0) {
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

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-bold">{t('title')}</h1>
        <span className="text-muted-foreground">
          {t('items', { count })}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-3">
        {/* Cart Items */}
        <div className="lg:col-span-2">
          <div className="space-y-4">
            {items.map((item) => {
              const key = item.variant
                ? `${item.id}-${item.variant}`
                : item.id
              const name = locale === 'zh' ? item.nameZh : item.name
              return (
                <div
                  key={key}
                  className="flex gap-4 rounded-lg border bg-card p-4"
                >
                  <Link
                    href={`/products/${item.slug}`}
                    className="relative h-24 w-24 shrink-0 overflow-hidden rounded-md bg-muted sm:h-32 sm:w-32"
                  >
                    <Image
                      src={item.image || '/placeholder.svg'}
                      alt={name}
                      fill
                      className="object-cover"
                      sizes="128px"
                    />
                  </Link>
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex justify-between">
                      <div>
                        <Link
                          href={`/products/${item.slug}`}
                          className="font-medium hover:text-primary"
                        >
                          {name}
                        </Link>
                        {item.variant && (
                          <p className="mt-1 text-sm text-muted-foreground">
                            {item.variant}
                          </p>
                        )}
                        <p className="mt-1 text-sm font-medium">
                          {formatPrice(item.price)}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        onClick={() => removeItem(item.id, item.variant)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() =>
                            updateQuantity(item.id, item.quantity - 1, item.variant)
                          }
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="w-10 text-center text-sm font-medium">
                          {item.quantity}
                        </span>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() =>
                            updateQuantity(item.id, item.quantity + 1, item.variant)
                          }
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>
                      <span className="font-semibold">
                        {formatPrice(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-6 flex items-center justify-between">
            <Link href="/products">
              <Button variant="ghost" className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                {tCommon('actions.continueShopping')}
              </Button>
            </Link>
            <Button variant="outline" onClick={clearCart}>
              {t('remove')} All
            </Button>
          </div>
        </div>

        {/* Order Summary */}
        <div>
          <div className="sticky top-24 rounded-lg border bg-card p-6">
            <h2 className="text-lg font-semibold">{t('title')}</h2>
            <Separator className="my-4" />

            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">{t('subtotal')}</span>
                <span>{formatPrice(total)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">{t('shipping')}</span>
                <span>
                  {shippingFee === 0 ? t('freeShipping') : formatPrice(shippingFee)}
                </span>
              </div>
              <Separator />
              <div className="flex justify-between font-semibold">
                <span>{t('total')}</span>
                <span className="text-lg">{formatPrice(total + shippingFee)}</span>
              </div>
            </div>

            <Link href="/checkout" className="mt-6 block">
              <Button className="w-full" size="lg">
                {tCommon('actions.checkout')}
              </Button>
            </Link>

            {shippingFee > 0 && (
              <p className="mt-3 text-center text-xs text-muted-foreground">
                Free shipping on orders over HK$500
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
