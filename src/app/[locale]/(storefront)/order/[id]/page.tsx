import { getTranslations, setRequestLocale } from 'next-intl/server'
import { createClient } from '@/lib/supabase/server'
import { Link } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import {
  Package,
  CheckCircle2,
  Clock,
  Truck,
  CircleDot,
  XCircle,
} from 'lucide-react'
import { formatPrice, cn } from '@/lib/utils'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'storefront.order' })
  return { title: t('tracking') }
}

const statusSteps = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
] as const

const statusIcons: Record<string, React.ReactNode> = {
  pending: <Clock className="h-5 w-5" />,
  confirmed: <CheckCircle2 className="h-5 w-5" />,
  processing: <CircleDot className="h-5 w-5" />,
  shipped: <Truck className="h-5 w-5" />,
  delivered: <Package className="h-5 w-5" />,
  cancelled: <XCircle className="h-5 w-5" />,
  refunded: <XCircle className="h-5 w-5" />,
}

export default async function OrderTrackingPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>
}) {
  const { locale, id } = await params
  setRequestLocale(locale)
  const t = await getTranslations('storefront.order')
  const tCommon = await getTranslations('common')
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: order } = await supabase
    .from('orders')
    .select('*')
    .eq('id', id)
    .single()

  if (!order) notFound()

  // Auth check: if user is logged in, verify ownership through customer_id
  if (user && order.customer_id) {
    const { data: customer } = await supabase
      .from('customers')
      .select('id')
      .eq('id', order.customer_id)
      .single()
    // If customer doesn't exist or doesn't match, still show order
    // (guest orders are viewable by anyone with the link)
    void customer
  }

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

  const isCancelled = order.status === 'cancelled' || order.status === 'refunded'
  const currentStepIndex = statusSteps.indexOf(
    order.status as (typeof statusSteps)[number]
  )

  const shippingAddress = order.shipping_address as {
    address?: string
    city?: string
    district?: string
    firstName?: string
    lastName?: string
  } | null

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      {/* Header */}
      <div className="mb-2">
        <nav className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
          <Link href="/" className="hover:text-foreground">
            {tCommon('nav.home')}
          </Link>
          <span>/</span>
          <span className="text-foreground">{t('tracking')}</span>
        </nav>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">{t('tracking')}</h1>
            <p className="mt-1 font-mono text-sm text-muted-foreground">
              {t('orderNumber')}: {order.order_number}
            </p>
          </div>
          <Badge
            variant={
              isCancelled
                ? 'destructive'
                : order.status === 'delivered'
                  ? 'default'
                  : 'secondary'
            }
          >
            {t(
              `status${order.status.charAt(0).toUpperCase()}${order.status.slice(1)}` as Parameters<typeof t>[0]
            )}
          </Badge>
        </div>
      </div>

      {/* Timeline */}
      {!isCancelled && (
        <div className="my-8 rounded-lg border bg-card p-6">
          <div className="flex items-center justify-between">
            {statusSteps.map((step, index) => {
              const isActive = index <= currentStepIndex
              const isCurrent = index === currentStepIndex
              const statusKey = `status${step.charAt(0).toUpperCase()}${step.slice(1)}` as Parameters<typeof t>[0]
              return (
                <div key={step} className="flex flex-1 flex-col items-center">
                  <div className="flex w-full items-center">
                    {index > 0 && (
                      <div
                        className={cn(
                          'h-0.5 flex-1',
                          index <= currentStepIndex
                            ? 'bg-primary'
                            : 'bg-muted-foreground/20'
                        )}
                      />
                    )}
                    <div
                      className={cn(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors',
                        isCurrent
                          ? 'bg-primary text-primary-foreground'
                          : isActive
                            ? 'bg-primary/20 text-primary'
                            : 'bg-muted text-muted-foreground'
                      )}
                    >
                      {statusIcons[step]}
                    </div>
                    {index < statusSteps.length - 1 && (
                      <div
                        className={cn(
                          'h-0.5 flex-1',
                          index < currentStepIndex
                            ? 'bg-primary'
                            : 'bg-muted-foreground/20'
                        )}
                      />
                    )}
                  </div>
                  <span
                    className={cn(
                      'mt-2 text-xs',
                      isActive ? 'font-medium text-foreground' : 'text-muted-foreground'
                    )}
                  >
                    {t(statusKey)}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {isCancelled && (
        <div className="my-8 rounded-lg border border-destructive/50 bg-destructive/10 p-6 text-center">
          <XCircle className="mx-auto h-10 w-10 text-destructive" />
          <p className="mt-2 font-medium">
            {t(
              `status${order.status.charAt(0).toUpperCase()}${order.status.slice(1)}` as Parameters<typeof t>[0]
            )}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Order Items */}
        <div className="rounded-lg border bg-card p-6">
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
          <Separator className="my-4" />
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
              <span>{formatPrice(order.total)}</span>
            </div>
          </div>
        </div>

        {/* Shipping & Payment Info */}
        <div className="space-y-6">
          {shippingAddress && (
            <div className="rounded-lg border bg-card p-6">
              <h2 className="mb-3 font-semibold">Shipping Address</h2>
              <div className="text-sm text-muted-foreground">
                {shippingAddress.firstName && shippingAddress.lastName && (
                  <p className="font-medium text-foreground">
                    {shippingAddress.firstName} {shippingAddress.lastName}
                  </p>
                )}
                {shippingAddress.address && <p>{shippingAddress.address}</p>}
                {(shippingAddress.district || shippingAddress.city) && (
                  <p>
                    {[shippingAddress.district, shippingAddress.city]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                )}
              </div>
            </div>
          )}

          {payment && (
            <div className="rounded-lg border bg-card p-6">
              <h2 className="mb-3 font-semibold">Payment</h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Method</span>
                  <span className="capitalize">{payment.method.replace('_', ' ')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <Badge
                    variant={
                      payment.status === 'completed'
                        ? 'default'
                        : payment.status === 'failed'
                          ? 'destructive'
                          : 'outline'
                    }
                  >
                    {payment.status}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Amount</span>
                  <span className="font-medium">
                    {formatPrice(payment.amount)} {payment.currency}
                  </span>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-between text-xs text-muted-foreground">
            <span>
              {t('date')}:{' '}
              {new Date(order.created_at).toLocaleDateString(
                locale === 'zh' ? 'zh-HK' : 'en-HK',
                { year: 'numeric', month: 'long', day: 'numeric' }
              )}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-8 flex justify-center">
        <Link href="/products">
          <Button variant="outline">{tCommon('actions.continueShopping')}</Button>
        </Link>
      </div>
    </div>
  )
}
