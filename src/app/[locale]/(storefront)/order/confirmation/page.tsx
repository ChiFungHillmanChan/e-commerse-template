import { getTranslations, setRequestLocale } from 'next-intl/server'
import { createClient } from '@/lib/supabase/server'
import { Link } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { CheckCircle2, Package } from 'lucide-react'
import { formatPrice } from '@/lib/utils'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'storefront.order' })
  return { title: t('confirmation') }
}

const statusVariant: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  pending: 'outline',
  confirmed: 'default',
  processing: 'secondary',
  shipped: 'default',
  delivered: 'default',
  cancelled: 'destructive',
  refunded: 'destructive',
}

export default async function OrderConfirmationPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ order_id?: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const { order_id } = await searchParams
  const t = await getTranslations('storefront.order')
  const tCommon = await getTranslations('common')
  const supabase = await createClient()

  if (!order_id) notFound()

  const { data: order } = await supabase
    .from('orders')
    .select('*')
    .eq('id', order_id)
    .single()

  if (!order) notFound()

  const { data: orderItems } = await supabase
    .from('order_items')
    .select('*')
    .eq('order_id', order.id)

  const { data: payment } = await supabase
    .from('payments')
    .select('*')
    .eq('order_id', order.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  const statusKey = `status${order.status.charAt(0).toUpperCase()}${order.status.slice(1)}` as keyof typeof statusVariant

  return (
    <div className="container mx-auto max-w-2xl px-4 py-12">
      <div className="text-center">
        <CheckCircle2 className="mx-auto h-16 w-16 text-green-500" />
        <h1 className="mt-4 text-3xl font-bold">{t('confirmation')}</h1>
        <p className="mt-2 text-muted-foreground">{t('thankYou')}</p>
      </div>

      <div className="mt-10 rounded-lg border bg-card p-6">
        {/* Order Info */}
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-muted-foreground">{t('orderNumber')}</span>
            <p className="mt-1 font-mono font-semibold">{order.order_number}</p>
          </div>
          <div>
            <span className="text-muted-foreground">{t('status')}</span>
            <div className="mt-1">
              <Badge variant={statusVariant[order.status] || 'outline'}>
                {t(statusKey)}
              </Badge>
            </div>
          </div>
          <div>
            <span className="text-muted-foreground">{t('date')}</span>
            <p className="mt-1">
              {new Date(order.created_at).toLocaleDateString(
                locale === 'zh' ? 'zh-HK' : 'en-HK',
                { year: 'numeric', month: 'long', day: 'numeric' }
              )}
            </p>
          </div>
          {payment && (
            <div>
              <span className="text-muted-foreground">Payment</span>
              <div className="mt-1">
                <Badge variant={payment.status === 'completed' ? 'default' : 'outline'}>
                  {payment.status}
                </Badge>
              </div>
            </div>
          )}
        </div>

        <Separator className="my-6" />

        {/* Order Items */}
        <h2 className="mb-4 font-semibold">{t('details')}</h2>
        <div className="space-y-3">
          {orderItems?.map((item) => {
            const snapshot = item.product_snapshot as {
              name_en?: string
              name_zh?: string
              name?: string
            }
            const name =
              locale === 'zh'
                ? snapshot?.name_zh || snapshot?.name || 'Product'
                : snapshot?.name_en || snapshot?.name || 'Product'
            return (
              <div key={item.id} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-muted-foreground" />
                  <span>{name}</span>
                  <span className="text-muted-foreground">x{item.quantity}</span>
                </div>
                <span className="font-medium">{formatPrice(item.total)}</span>
              </div>
            )
          })}
        </div>

        <Separator className="my-6" />

        {/* Totals */}
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Subtotal</span>
            <span>{formatPrice(order.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Shipping</span>
            <span>
              {order.shipping_fee === 0 ? 'Free' : formatPrice(order.shipping_fee)}
            </span>
          </div>
          <Separator />
          <div className="flex justify-between font-semibold">
            <span>Total</span>
            <span className="text-lg">{formatPrice(order.total)}</span>
          </div>
        </div>
      </div>

      {/* Shipping Address */}
      {order.shipping_address && (
        <div className="mt-6 rounded-lg border bg-card p-6">
          <h2 className="mb-3 font-semibold">Shipping Address</h2>
          <div className="text-sm text-muted-foreground">
            {(() => {
              const addr = order.shipping_address as { line1?: string; line2?: string; city?: string; country?: string }
              return (
                <>
                  {addr.line1 && <p>{addr.line1}</p>}
                  {addr.line2 && <p>{addr.line2}</p>}
                  {addr.city && <p>{addr.city}</p>}
                  {addr.country && <p>{addr.country}</p>}
                </>
              )
            })()}
          </div>
        </div>
      )}

      {/* Timeline */}
      <div className="mt-6 rounded-lg border bg-muted/50 p-4 text-center text-sm text-muted-foreground">
        <p>Your order is being processed. We&apos;ll email you when it ships.</p>
      </div>

      <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
        <Link href={`/order/${order.id}`}>
          <Button variant="outline">{t('tracking')}</Button>
        </Link>
        <Link href="/products">
          <Button>{tCommon('actions.continueShopping')}</Button>
        </Link>
      </div>
    </div>
  )
}
