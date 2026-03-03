import { getTranslations, setRequestLocale } from 'next-intl/server'
import { createClient } from '@/lib/supabase/server'
import type { Database } from '@/lib/supabase/types'
import { Link } from '@/i18n/navigation'
import { redirect } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Package, ArrowRight } from 'lucide-react'
import { formatPrice } from '@/lib/utils'
import type { Metadata } from 'next'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'storefront.order' })
  return { title: t('history') }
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

export default async function OrderHistoryPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('storefront.order')
  const tAccount = await getTranslations('storefront.account')
  const tCommon = await getTranslations('common')
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect({ href: '/', locale })
    return
  }

  // Find customer record for the user
  const { data: customer } = await supabase
    .from('customers')
    .select('id')
    .eq('id', user.id)
    .single()

  type OrderRow = Database['public']['Tables']['orders']['Row']
  let orders: OrderRow[] = []

  if (customer) {
    const { data } = await supabase
      .from('orders')
      .select('*')
      .eq('customer_id', customer.id)
      .order('created_at', { ascending: false })

    orders = data || []
  }

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <nav className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/account" className="hover:text-foreground">
          {tAccount('title')}
        </Link>
        <span>/</span>
        <span className="text-foreground">{t('history')}</span>
      </nav>

      <h1 className="text-3xl font-bold">{t('history')}</h1>

      <div className="mt-8">
        {orders && orders.length > 0 ? (
          <div className="space-y-4">
            {orders.map((order) => {
              const statusKey = `status${order.status.charAt(0).toUpperCase()}${order.status.slice(1)}` as Parameters<typeof t>[0]
              return (
                <div
                  key={order.id}
                  className="rounded-lg border bg-card p-6 transition-shadow hover:shadow-sm"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-3">
                        <h3 className="font-mono text-sm font-semibold">
                          {order.order_number}
                        </h3>
                        <Badge variant={statusVariant[order.status] || 'outline'}>
                          {t(statusKey)}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {new Date(order.created_at).toLocaleDateString(
                          locale === 'zh' ? 'zh-HK' : 'en-HK',
                          {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                          }
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-lg font-semibold">
                        {formatPrice(order.total)}
                      </span>
                      <Link href={`/order/${order.id}`}>
                        <Button variant="outline" size="sm" className="gap-1">
                          {t('details')}
                          <ArrowRight className="h-3 w-3" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Package className="mb-4 h-16 w-16 text-muted-foreground" />
            <p className="text-lg text-muted-foreground">{tCommon('empty.orders')}</p>
            <Link href="/products" className="mt-4">
              <Button>{tCommon('actions.continueShopping')}</Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
