'use client'

import Image from 'next/image'
import { Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetFooter,
} from '@/components/ui/sheet'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useCart } from '@/hooks/use-cart'
import { Link } from '@/i18n/navigation'
import { formatPrice } from '@/lib/utils'
import { useLocale } from 'next-intl'

export function CartSheet() {
  const t = useTranslations('storefront.cart')
  const tCommon = useTranslations('common')
  const locale = useLocale()
  const { items, removeItem, updateQuantity, itemCount, subtotal } = useCart()
  const count = itemCount()

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <ShoppingCart className="h-5 w-5" />
          {count > 0 && (
            <Badge className="absolute -right-1 -top-1 h-5 w-5 rounded-full p-0 text-[10px]">
              {count}
            </Badge>
          )}
          <span className="sr-only">{tCommon('nav.cart')}</span>
        </Button>
      </SheetTrigger>
      <SheetContent className="flex w-full flex-col sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{t('title')}</SheetTitle>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4">
            <ShoppingCart className="h-12 w-12 text-muted-foreground" />
            <p className="text-muted-foreground">{tCommon('empty.cart')}</p>
            <SheetTrigger asChild>
              <Link href="/products">
                <Button>{tCommon('actions.continueShopping')}</Button>
              </Link>
            </SheetTrigger>
          </div>
        ) : (
          <>
            <ScrollArea className="flex-1 -mx-6 px-6">
              <div className="space-y-4">
                {items.map((item) => {
                  const key = item.variant
                    ? `${item.id}-${item.variant}`
                    : item.id
                  const name = locale === 'zh' ? item.nameZh : item.name
                  return (
                    <div key={key} className="flex gap-4">
                      <div className="relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-md bg-muted">
                        <Image
                          src={item.image || '/placeholder.svg'}
                          alt={name}
                          fill
                          className="object-cover"
                          sizes="80px"
                        />
                      </div>
                      <div className="flex flex-1 flex-col">
                        <div className="flex justify-between">
                          <div>
                            <h4 className="text-sm font-medium line-clamp-1">
                              {name}
                            </h4>
                            {item.variant && (
                              <p className="text-xs text-muted-foreground">
                                {item.variant}
                              </p>
                            )}
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => removeItem(item.id, item.variant)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        <div className="mt-auto flex items-center justify-between">
                          <div className="flex items-center gap-1">
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() =>
                                updateQuantity(
                                  item.id,
                                  item.quantity - 1,
                                  item.variant
                                )
                              }
                            >
                              <Minus className="h-3 w-3" />
                            </Button>
                            <span className="w-8 text-center text-sm">
                              {item.quantity}
                            </span>
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() =>
                                updateQuantity(
                                  item.id,
                                  item.quantity + 1,
                                  item.variant
                                )
                              }
                            >
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                          <span className="text-sm font-medium">
                            {formatPrice(item.price * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </ScrollArea>

            <div className="space-y-4 pt-4">
              <Separator />
              <div className="flex justify-between text-sm">
                <span>{t('subtotal')}</span>
                <span className="font-medium">{formatPrice(subtotal())}</span>
              </div>
              <SheetFooter className="flex-col gap-2 sm:flex-col">
                <SheetTrigger asChild>
                  <Link href="/checkout" className="w-full">
                    <Button className="w-full">{tCommon('actions.checkout')}</Button>
                  </Link>
                </SheetTrigger>
                <SheetTrigger asChild>
                  <Link href="/cart" className="w-full">
                    <Button variant="outline" className="w-full">
                      {t('title')}
                    </Button>
                  </Link>
                </SheetTrigger>
              </SheetFooter>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
