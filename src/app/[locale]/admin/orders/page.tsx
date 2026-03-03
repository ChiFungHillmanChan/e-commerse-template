import { getTranslations, setRequestLocale } from 'next-intl/server'
import { createClient } from '@/lib/supabase/server'
import { OrdersTable } from './orders-table'

export default async function OrdersPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('admin.orders')
  const supabase = await createClient()

  const { data: orders } = await supabase
    .from('orders')
    .select('*, customers(first_name, last_name, email), payments(method, status)')
    .order('created_at', { ascending: false })

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">{t('title')}</h1>
      <OrdersTable orders={orders ?? []} locale={locale} />
    </div>
  )
}
